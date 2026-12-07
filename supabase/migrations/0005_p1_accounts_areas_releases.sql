-- P1 (owner decisions of 2026-12-07): account deletion and data export (B-14), service areas with polygon boundaries
-- (B-1, A-8: Nairobi is the pilot city; neighbourhood boundaries pending approval), per-app release policy for the
-- update-required screens (H-8). No geographical boundary is created or activated here.

-- New maker-checker actions. Added here, used only by the API (an enum value can't be used in the transaction that adds it).
alter type public.approval_action add value if not exists 'service_area.activate';
alter type public.approval_action add value if not exists 'service_area.change';
alter type public.approval_action add value if not exists 'app_release.change';

-- ---------- cities and service areas ----------
create table public.cities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  country_code text not null default 'KE' check (country_code ~ '^[A-Z]{2}$'),
  status text not null default 'planned' check (status in ('planned', 'pilot', 'live', 'paused')),
  timezone text not null default 'Africa/Nairobi',
  created_at timestamptz not null default now(),
  unique (country_code, name)
);
-- The pilot city (owner decision, 2026-12-07). A city is never a delivery zone: only its service areas are.
insert into public.cities (name, country_code, status) values ('Nairobi', 'KE', 'pilot');

-- A neighbourhood delivery zone. The boundary is a GeoJSON Polygon or MultiPolygon in WGS84 (lng, lat), validated
-- by the API; the bounding box narrows the point-in-polygon check. Every business value is nullable: nothing is
-- invented. An area can only be ACTIVE once its boundary, delivery fee and ordering hours are set (and approved).
create table public.service_areas (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references public.cities (id) on delete restrict,
  name text not null check (length(trim(name)) between 2 and 80),
  status text not null default 'draft' check (status in ('draft', 'active', 'inactive')),
  boundary jsonb check (boundary is null or boundary ->> 'type' in ('Polygon', 'MultiPolygon')),
  bbox_min_lng double precision, bbox_min_lat double precision, bbox_max_lng double precision, bbox_max_lat double precision,
  area_km2 numeric(10, 3),
  boundary_note text,
  -- Delivery charges in whole KSh (B-3 open: values are configured here, never in code).
  delivery_fee_ksh integer check (delivery_fee_ksh is null or delivery_fee_ksh >= 0),
  extra_shop_fee_ksh integer check (extra_shop_fee_ksh is null or extra_shop_fee_ksh >= 0),
  distance_charge_per_km_ksh integer check (distance_charge_per_km_ksh is null or distance_charge_per_km_ksh >= 0),
  distance_charge_from_km numeric(5, 2) check (distance_charge_from_km is null or distance_charge_from_km >= 0),
  max_shops_per_order integer check (max_shops_per_order is null or max_shops_per_order between 1 and 20),
  shop_request_radius_m integer check (shop_request_radius_m is null or shop_request_radius_m between 100 and 20000),
  -- Operational availability: ordering hours in the city's time zone, and a pause switch.
  ordering_opens time,
  ordering_closes time,
  accepting_orders boolean not null default true,
  label text not null default 'pilot' check (label in ('pilot', 'final')),
  version integer not null default 1,
  activated_at timestamptz,
  activation_approval_ref text,
  created_by uuid not null,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (city_id, name),
  constraint service_area_bbox check (
    (boundary is null and bbox_min_lng is null and bbox_min_lat is null and bbox_max_lng is null and bbox_max_lat is null)
    or (boundary is not null and bbox_min_lng <= bbox_max_lng and bbox_min_lat <= bbox_max_lat)),
  constraint service_area_active_complete check (
    status <> 'active' or (boundary is not null and delivery_fee_ksh is not null and ordering_opens is not null
                           and ordering_closes is not null and activated_at is not null and activation_approval_ref is not null))
);
create index service_areas_active_bbox on public.service_areas (bbox_min_lng, bbox_max_lng, bbox_min_lat, bbox_max_lat) where status = 'active';
create trigger service_areas_touch before update on public.service_areas for each row execute function app.touch_updated_at();

-- Customers outside every active area can ask to be told when Mtaani opens near them (C06). The point is rounded
-- to about 100 m; it is personal data and is deleted with the account.
create table public.service_area_waitlist (
  user_id uuid primary key references auth.users (id) on delete cascade,
  lat numeric(7, 3) not null check (lat between -90 and 90),
  lng numeric(8, 3) not null check (lng between -180 and 180),
  city_id uuid references public.cities (id),
  created_at timestamptz not null default now(),
  notified_at timestamptz,
  notified_area_id uuid references public.service_areas (id)
);

-- ---------- account deletion (B-14) ----------
-- A request waits out a 30-day grace period (owner decision), can be cancelled until then, and is then processed
-- by the worker: personal data is deleted or anonymised; records the law requires (financial, tax, fraud, dispute)
-- are kept under restricted access. Requests are kept as the record that the deletion happened.
create table public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  app text not null check (app in ('customer', 'shop', 'rider')),
  status text not null default 'scheduled' check (status in ('scheduled', 'cancelled', 'processing', 'completed', 'failed')),
  reason text check (reason is null or length(reason) <= 500),
  requested_at timestamptz not null default now(),
  scheduled_for timestamptz not null,
  cancelled_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  attempts integer not null default 0,
  failure_reason text,
  retained jsonb not null default '[]'::jsonb,
  constraint deletion_grace_period check (scheduled_for >= requested_at + interval '30 days'),
  constraint deletion_cancel_recorded check (status <> 'cancelled' or cancelled_at is not null),
  constraint deletion_complete_recorded check (status <> 'completed' or completed_at is not null)
);
create unique index deletion_one_open_per_user on public.account_deletion_requests (user_id) where status in ('scheduled', 'processing');
create index deletion_due on public.account_deletion_requests (scheduled_for) where status in ('scheduled', 'failed');

create or replace function app.deletion_request_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then raise exception 'deletion requests are records and cannot be deleted' using errcode = 'P0001'; end if;
  if old.status in ('cancelled', 'completed') then
    raise exception 'deletion request is already %', old.status using errcode = 'P0001';
  end if;
  if new.user_id <> old.user_id or new.requested_at <> old.requested_at or new.scheduled_for <> old.scheduled_for then
    raise exception 'deletion request dates and owner are immutable' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger deletion_request_guard before update or delete on public.account_deletion_requests
  for each row execute function app.deletion_request_guard();

-- Personal data exports are generated on request and not stored; this table records that one was given.
create table public.data_export_requests (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  app text not null check (app in ('customer', 'shop', 'rider')),
  format text not null default 'json' check (format in ('json')),
  bytes integer,
  created_at timestamptz not null default now()
);
create index data_export_user on public.data_export_requests (user_id, created_at desc);

-- ---------- app release policy per app and platform (H-8) ----------
-- The API tells each app whether it must or may update. Changing a row is maker-checker (app_release.change).
-- No row = no update prompt and no version gate for that app.
create table public.app_release_policies (
  app text not null check (app in ('customer', 'shop', 'rider')),
  platform text not null check (platform in ('android', 'ios')),
  min_supported_version text check (min_supported_version is null or min_supported_version ~ '^\d+\.\d+\.\d+$'),
  latest_version text check (latest_version is null or latest_version ~ '^\d+\.\d+\.\d+$'),
  store_url text check (store_url is null or store_url ~ '^https://'),
  message text check (message is null or length(message) <= 300),
  updated_by uuid,
  approval_ref text,
  updated_at timestamptz not null default now(),
  primary key (app, platform)
);
create trigger app_release_policies_touch before update on public.app_release_policies for each row execute function app.touch_updated_at();

-- ---------- row level security: API only ----------
alter table public.cities enable row level security;
alter table public.service_areas enable row level security;
alter table public.service_area_waitlist enable row level security;
alter table public.account_deletion_requests enable row level security;
alter table public.data_export_requests enable row level security;
alter table public.app_release_policies enable row level security;
revoke all on public.cities, public.service_areas, public.service_area_waitlist, public.account_deletion_requests,
  public.data_export_requests, public.app_release_policies from anon, authenticated;
-- Deletion requests are the record of an erasure: nobody, including the service role, may delete them.
revoke delete, truncate on public.account_deletion_requests from service_role;

-- Phase 0 foundations: profiles & roles, consents, pilot config, approvals (maker-checker), audit log, idempotency.
-- Decisions: D-6 maker-checker, D-14 immutable history, D-19 central config with pilot labels.

create extension if not exists pgcrypto with schema extensions;
create extension if not exists citext with schema extensions;
create schema if not exists app;

-- ---------- enums ----------
create type public.app_role as enum ('customer', 'shop_member', 'rider', 'staff');
create type public.staff_role as enum ('super_admin', 'ops_manager', 'finance_manager', 'fraud_investigator', 'customer_support', 'verification');
create type public.approval_status as enum ('pending', 'approved', 'rejected', 'escalated', 'cancelled');
create type public.approval_action as enum (
  'refund.above_limit', 'hold.place', 'hold.release', 'hold.outcome', 'payout_destination.verify', 'float.topup',
  'case.decision', 'config.publish', 'ledger.adjustment', 'verification.reject', 'staff.role_change', 'account.restrict');
create type public.actor_kind as enum ('staff', 'system', 'user');

-- ---------- helpers ----------
create or replace function app.forbid_mutation() returns trigger language plpgsql as $$
begin
  raise exception 'append-only table %: % is not allowed', tg_table_name, tg_op using errcode = 'P0001';
end $$;

create or replace function app.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

-- ---------- identity ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  phone_e164 text check (phone_e164 is null or phone_e164 ~ '^\+254[17][0-9]{8}$'),
  full_name text,
  locale text not null default 'en' check (locale in ('en', 'sw')),
  data_saver boolean not null default false,
  sms_updates boolean not null default true,
  status text not null default 'active' check (status in ('active', 'restricted', 'deleted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index profiles_phone_active on public.profiles (phone_e164) where status <> 'deleted';
create trigger profiles_touch before update on public.profiles for each row execute function app.touch_updated_at();

create table public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.app_role not null,
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table public.staff_members (
  user_id uuid primary key references auth.users (id) on delete restrict,
  staff_role public.staff_role not null,
  region_scope text,
  status text not null default 'active' check (status in ('active', 'suspended', 'deactivated')),
  mfa_enrolled_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.consents (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('terms', 'privacy', 'location', 'identity_documents', 'device_signals')),
  version text not null,
  granted boolean not null,
  at timestamptz not null default now(),
  ip inet
);
create trigger consents_append_only before update or delete on public.consents for each row execute function app.forbid_mutation();

-- ---------- configuration (all pilot business values live here, never in code) ----------
create table public.config_values (
  id bigint generated always as identity primary key,
  key text not null,
  scope_type text not null default 'global' check (scope_type in ('global', 'neighbourhood', 'category')),
  scope_id uuid,
  value jsonb not null,
  version integer not null,
  status text not null default 'draft' check (status in ('draft', 'pending_approval', 'published', 'superseded')),
  label text not null default 'pilot' check (label in ('pilot', 'final')),
  description text,
  effective_from timestamptz,
  approval_id uuid,
  created_by uuid,
  created_at timestamptz not null default now(),
  unique (key, scope_type, scope_id, version)
);
create unique index config_one_published on public.config_values (key, scope_type, coalesce(scope_id, '00000000-0000-0000-0000-000000000000'::uuid)) where status = 'published';

create or replace function app.config_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    if old.status in ('published', 'superseded') then raise exception 'published config is history and cannot be deleted' using errcode = 'P0001'; end if;
    return old;
  end if;
  if old.status in ('published', 'superseded') then
    if old.status = 'published' and new.status = 'superseded'
       and new.value = old.value and new.key = old.key and new.version = old.version then
      return new;
    end if;
    raise exception 'published config is immutable; create a new version' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger config_guard before update or delete on public.config_values for each row execute function app.config_guard();

-- ---------- approvals (maker-checker, D-6) ----------
create sequence public.approval_ref_seq start 2000;
create table public.approval_requests (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default ('APR-' || nextval('public.approval_ref_seq')),
  action public.approval_action not null,
  payload jsonb not null default '{}'::jsonb,
  reason text not null check (length(trim(reason)) > 0),
  required_roles public.staff_role[] not null check (cardinality(required_roles) > 0),
  requested_by uuid not null,
  status public.approval_status not null default 'pending',
  due_at timestamptz not null,
  escalated_at timestamptz,
  decided_by uuid,
  decision_note text,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  -- The person who initiates an action can never approve or reject it.
  constraint approval_no_self_decision check (decided_by is null or decided_by <> requested_by),
  constraint approval_decision_recorded check (
    status not in ('approved', 'rejected')
    or (decided_by is not null and decided_at is not null and length(trim(coalesce(decision_note, ''))) > 0)),
  constraint approval_escalation_recorded check (status <> 'escalated' or escalated_at is not null)
);
create index approval_status_due on public.approval_requests (status, due_at);
create index approval_requested_by on public.approval_requests (requested_by, created_at desc);

create or replace function app.approval_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then raise exception 'approval requests cannot be deleted' using errcode = 'P0001'; end if;
  if old.status in ('approved', 'rejected', 'cancelled') then
    raise exception 'approval % is already %', old.ref, old.status using errcode = 'P0001';
  end if;
  if new.payload is distinct from old.payload or new.action <> old.action or new.requested_by <> old.requested_by
     or new.reason <> old.reason or new.ref <> old.ref then
    raise exception 'approval request content is immutable' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger approval_guard before update or delete on public.approval_requests for each row execute function app.approval_guard();

-- ---------- audit log (append-only, hash-chained) ----------
create table public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default clock_timestamp(),
  actor_id uuid,
  actor_kind public.actor_kind not null,
  actor_role text,
  action text not null,
  action_group text not null,
  account_type text,
  account_id text,
  transaction_type text,
  transaction_ref text,
  before jsonb,
  after jsonb,
  approval_ref text,
  ip inet,
  user_agent text,
  request_id text,
  prev_hash text,
  hash text not null
);
create index audit_at on public.audit_log (at desc);
create index audit_actor on public.audit_log (actor_id, at desc);
create index audit_action on public.audit_log (action, at desc);
create index audit_group on public.audit_log (action_group, at desc);
create index audit_account on public.audit_log (account_type, account_id, at desc);
create index audit_txn on public.audit_log (transaction_ref);

create or replace function app.audit_row_digest(r public.audit_log) returns text language sql immutable as $$
  select encode(extensions.digest(
    coalesce(r.prev_hash, '') || '|' || to_char(r.at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US') || '|' ||
    coalesce(r.actor_id::text, '') || '|' || r.actor_kind::text || '|' || coalesce(r.actor_role, '') || '|' ||
    r.action || '|' || r.action_group || '|' || coalesce(r.account_type, '') || '|' || coalesce(r.account_id, '') || '|' ||
    coalesce(r.transaction_type, '') || '|' || coalesce(r.transaction_ref, '') || '|' ||
    coalesce(r.before::text, '') || '|' || coalesce(r.after::text, '') || '|' || coalesce(r.approval_ref, '') || '|' ||
    coalesce(r.request_id, ''), 'sha256'), 'hex')
$$;

create or replace function app.audit_chain() returns trigger language plpgsql as $$
begin
  -- Serialise appends so every row links to exactly one predecessor.
  perform pg_advisory_xact_lock(hashtext('public.audit_log.chain'));
  select hash into new.prev_hash from public.audit_log order by id desc limit 1;
  new.hash := app.audit_row_digest(new);
  return new;
end $$;
create trigger audit_chain before insert on public.audit_log for each row execute function app.audit_chain();
create trigger audit_append_only before update or delete on public.audit_log for each row execute function app.forbid_mutation();
create trigger audit_no_truncate before truncate on public.audit_log execute function app.forbid_mutation();

-- ---------- idempotency ----------
create table public.idempotency_keys (
  user_id uuid not null,
  route text not null,
  key text not null check (length(key) between 8 and 200),
  request_hash text not null,
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  response_status integer,
  response_body jsonb,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours',
  primary key (user_id, route, key)
);

-- ---------- row level security: on everywhere, deny by default ----------
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.staff_members enable row level security;
alter table public.consents enable row level security;
alter table public.config_values enable row level security;
alter table public.approval_requests enable row level security;
alter table public.audit_log enable row level security;
alter table public.idempotency_keys enable row level security;

revoke all on public.profiles, public.user_roles, public.staff_members, public.consents, public.config_values,
  public.approval_requests, public.audit_log, public.idempotency_keys from anon, authenticated;

-- Clients may read their own profile, roles and consents, and change only harmless profile preferences.
grant select on public.profiles, public.user_roles, public.consents to authenticated;
grant update (full_name, locale, data_saver, sms_updates) on public.profiles to authenticated;
create policy profiles_own_read on public.profiles for select to authenticated using (id = auth.uid());
create policy profiles_own_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy user_roles_own_read on public.user_roles for select to authenticated using (user_id = auth.uid());
create policy consents_own_read on public.consents for select to authenticated using (user_id = auth.uid());
-- staff_members, config_values, approval_requests, audit_log, idempotency_keys: no client policies (API only).

-- Defence in depth: nobody, including the service role, may rewrite history.
revoke update, delete, truncate on public.audit_log, public.consents from service_role;

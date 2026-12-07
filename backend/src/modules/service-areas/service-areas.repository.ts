import type { Boundary, BBox } from '@mtaani/utils';
import type { Queryable } from '../../database/db';

export interface ServiceAreaRow {
  id: string;
  cityId: string;
  cityName: string;
  cityTimezone: string;
  name: string;
  status: 'draft' | 'active' | 'inactive';
  boundary: Boundary | null;
  boundaryNote: string | null;
  areaKm2: number | null;
  deliveryFeeKsh: number | null;
  extraShopFeeKsh: number | null;
  distanceChargePerKmKsh: number | null;
  distanceChargeFromKm: number | null;
  maxShopsPerOrder: number | null;
  shopRequestRadiusM: number | null;
  orderingOpens: string | null;
  orderingCloses: string | null;
  acceptingOrders: boolean;
  label: 'pilot' | 'final';
  version: number;
  activatedAt: string | null;
  activationApprovalRef: string | null;
  updatedAt: string;
}

const SELECT = `
  select a.id, a.city_id as "cityId", c.name as "cityName", c.timezone as "cityTimezone", a.name, a.status, a.boundary,
         a.boundary_note as "boundaryNote", a.area_km2::float8 as "areaKm2", a.delivery_fee_ksh as "deliveryFeeKsh",
         a.extra_shop_fee_ksh as "extraShopFeeKsh", a.distance_charge_per_km_ksh as "distanceChargePerKmKsh",
         a.distance_charge_from_km::float8 as "distanceChargeFromKm", a.max_shops_per_order as "maxShopsPerOrder",
         a.shop_request_radius_m as "shopRequestRadiusM", to_char(a.ordering_opens, 'HH24:MI') as "orderingOpens",
         to_char(a.ordering_closes, 'HH24:MI') as "orderingCloses", a.accepting_orders as "acceptingOrders", a.label,
         a.version, a.activated_at as "activatedAt", a.activation_approval_ref as "activationApprovalRef", a.updated_at as "updatedAt"
    from public.service_areas a join public.cities c on c.id = a.city_id`;

/** Columns staff may set; the API maps camelCase fields to these. */
export const SETTABLE: Record<string, string> = {
  name: 'name',
  boundaryNote: 'boundary_note',
  deliveryFeeKsh: 'delivery_fee_ksh',
  extraShopFeeKsh: 'extra_shop_fee_ksh',
  distanceChargePerKmKsh: 'distance_charge_per_km_ksh',
  distanceChargeFromKm: 'distance_charge_from_km',
  maxShopsPerOrder: 'max_shops_per_order',
  shopRequestRadiusM: 'shop_request_radius_m',
  orderingOpens: 'ordering_opens',
  orderingCloses: 'ordering_closes',
  acceptingOrders: 'accepting_orders',
};

export interface GeometryColumns { boundary: Boundary | null; bbox: BBox | null; areaKm2: number | null }

export async function listCities(q: Queryable) {
  const r = await q.query(`select id, name, country_code as "countryCode", status from public.cities order by name`);
  return r.rows as { id: string; name: string; countryCode: string; status: 'planned' | 'pilot' | 'live' | 'paused' }[];
}

export async function cityExists(q: Queryable, id: string): Promise<boolean> {
  return (await q.query('select 1 from public.cities where id = $1', [id])).rowCount === 1;
}

export async function listAreas(q: Queryable): Promise<ServiceAreaRow[]> {
  return (await q.query<ServiceAreaRow>(`${SELECT} order by c.name, a.name`)).rows;
}

export async function findArea(q: Queryable, id: string, opts: { forUpdate?: boolean } = {}): Promise<ServiceAreaRow | null> {
  const r = await q.query<ServiceAreaRow>(`${SELECT} where a.id = $1 ${opts.forUpdate ? 'for update of a' : ''}`, [id]);
  return r.rows[0] ?? null;
}

/** Active areas whose bounding box contains the point (the exact polygon test is done by the caller). */
export async function activeAreasNear(q: Queryable, lat: number, lng: number): Promise<ServiceAreaRow[]> {
  const r = await q.query<ServiceAreaRow>(
    `${SELECT} where a.status = 'active' and a.bbox_min_lng <= $2 and a.bbox_max_lng >= $2 and a.bbox_min_lat <= $1 and a.bbox_max_lat >= $1
      order by a.activated_at`,
    [lat, lng],
  );
  return r.rows;
}

export async function activeAreas(q: Queryable, exceptId?: string): Promise<ServiceAreaRow[]> {
  return (await q.query<ServiceAreaRow>(`${SELECT} where a.status = 'active' and a.id is distinct from $1`, [exceptId ?? null])).rows;
}

function geometryParams(g: GeometryColumns) {
  return [g.boundary ? JSON.stringify(g.boundary) : null, g.bbox?.minLng ?? null, g.bbox?.minLat ?? null, g.bbox?.maxLng ?? null, g.bbox?.maxLat ?? null, g.areaKm2];
}

export async function insertArea(q: Queryable, cityId: string, fields: Record<string, unknown>, geometry: GeometryColumns | null, createdBy: string): Promise<string> {
  const cols = Object.keys(fields).filter((k) => k in SETTABLE);
  const values = cols.map((k) => fields[k]);
  const geo = geometry ? geometryParams(geometry) : [null, null, null, null, null, null];
  const r = await q.query<{ id: string }>(
    `insert into public.service_areas (city_id, created_by, boundary, bbox_min_lng, bbox_min_lat, bbox_max_lng, bbox_max_lat, area_km2${cols.map((c) => `, ${SETTABLE[c]}`).join('')})
     values ($1, $2, $3::jsonb, $4, $5, $6, $7, $8${cols.map((_, i) => `, $${i + 9}`).join('')}) returning id`,
    [cityId, createdBy, ...geo, ...values],
  );
  return r.rows[0]!.id;
}

/** Applies settings (and, when given, a new boundary). Bumps the version. */
export async function updateArea(q: Queryable, id: string, fields: Record<string, unknown>, geometry: GeometryColumns | undefined, updatedBy: string) {
  const cols = Object.keys(fields).filter((k) => k in SETTABLE);
  const sets = cols.map((c, i) => `${SETTABLE[c]} = $${i + 3}`);
  const params: unknown[] = [id, updatedBy, ...cols.map((c) => fields[c])];
  if (geometry) {
    const base = params.length;
    sets.push(`boundary = $${base + 1}::jsonb`, `bbox_min_lng = $${base + 2}`, `bbox_min_lat = $${base + 3}`, `bbox_max_lng = $${base + 4}`,
      `bbox_max_lat = $${base + 5}`, `area_km2 = $${base + 6}`);
    params.push(...geometryParams(geometry));
  }
  await q.query(`update public.service_areas set ${[...sets, 'updated_by = $2', 'version = version + 1'].join(', ')} where id = $1`, params);
}

export async function setStatus(q: Queryable, id: string, status: 'active' | 'inactive', by: string, approvalRef: string | null) {
  await q.query(
    `update public.service_areas set status = $2, updated_by = $3,
       activated_at = case when $2 = 'active' then now() else activated_at end,
       activation_approval_ref = case when $2 = 'active' then $4 else activation_approval_ref end
     where id = $1`,
    [id, status, by, approvalRef],
  );
}

/** Pending approval refs per area (activation or change requests not yet decided). */
export async function pendingApprovalRefs(q: Queryable): Promise<Map<string, string>> {
  const r = await q.query<{ areaId: string; ref: string }>(
    `select payload ->> 'areaId' as "areaId", ref from public.approval_requests
      where action in ('service_area.activate', 'service_area.change') and status in ('pending', 'escalated')`,
  );
  return new Map(r.rows.map((x) => [x.areaId, x.ref]));
}

// ---------- waitlist (C06) ----------
export async function onWaitlist(q: Queryable, userId: string): Promise<boolean> {
  return (await q.query('select 1 from public.service_area_waitlist where user_id = $1', [userId])).rowCount === 1;
}

export async function joinWaitlist(q: Queryable, userId: string, lat: number, lng: number) {
  await q.query(
    `insert into public.service_area_waitlist (user_id, lat, lng) values ($1, round($2::numeric, 3), round($3::numeric, 3))
     on conflict (user_id) do update set lat = excluded.lat, lng = excluded.lng, created_at = now(), notified_at = null, notified_area_id = null`,
    [userId, lat, lng],
  );
}

export async function leaveWaitlist(q: Queryable, userId: string) {
  await q.query('delete from public.service_area_waitlist where user_id = $1', [userId]);
}

export async function waitlistToNotify(q: Queryable, limit: number) {
  const r = await q.query<{ userId: string; lat: number; lng: number; phone: string | null; smsUpdates: boolean }>(
    `select w.user_id as "userId", w.lat::float8 as lat, w.lng::float8 as lng, p.phone_e164 as phone, coalesce(p.sms_updates, false) as "smsUpdates"
       from public.service_area_waitlist w left join public.profiles p on p.id = w.user_id and p.status = 'active'
      where w.notified_at is null order by w.created_at limit $1 for update of w skip locked`,
    [limit],
  );
  return r.rows;
}

export async function markNotified(q: Queryable, userId: string, areaId: string) {
  await q.query('update public.service_area_waitlist set notified_at = now(), notified_area_id = $2 where user_id = $1', [userId, areaId]);
}

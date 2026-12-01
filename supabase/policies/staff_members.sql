-- RLS for public.staff_members — readable copy of statements in supabase/migrations/0001_core.sql. A test checks each still exists there.
alter table public.staff_members enable row level security;
revoke all on public.profiles, public.user_roles, public.staff_members, public.consents, public.config_values,
  public.approval_requests, public.audit_log, public.idempotency_keys from anon, authenticated;
-- No client policies: staff_members is read and written only by the API (deny by default).

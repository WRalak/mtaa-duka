-- RLS for public.staff_members — readable copy of statements in infrastructure/supabase/migrations/0001_core.sql. A test checks each still exists there.
alter table public.staff_members enable row level security;
revoke all on public.profiles, public.user_roles, public.staff_members, public.consents, public.config_values,
  public.approval_requests, public.audit_log, public.idempotency_keys from anon, authenticated;
-- 0004_auth.sql: the Supabase Auth hook reads roles to put them in access tokens.
create policy staff_members_auth_hook_read on public.staff_members for select to supabase_auth_admin using (true);

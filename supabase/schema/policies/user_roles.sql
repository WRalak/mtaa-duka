-- RLS for public.user_roles — readable copy of statements in infrastructure/supabase/migrations/0001_core.sql. A test checks each still exists there.
alter table public.user_roles enable row level security;
revoke all on public.profiles, public.user_roles, public.staff_members, public.consents, public.config_values,
  public.approval_requests, public.audit_log, public.idempotency_keys from anon, authenticated;
grant select on public.profiles, public.user_roles, public.consents to authenticated;
create policy user_roles_own_read on public.user_roles for select to authenticated using (user_id = auth.uid());
-- 0004_auth.sql: the Supabase Auth hook reads roles to put them in access tokens.
create policy user_roles_auth_hook_read on public.user_roles for select to supabase_auth_admin using (true);

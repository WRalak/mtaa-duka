-- RLS for public.audit_log — readable copy of statements in infrastructure/supabase/migrations/0001_core.sql. A test checks each still exists there.
alter table public.audit_log enable row level security;
revoke all on public.profiles, public.user_roles, public.staff_members, public.consents, public.config_values,
  public.approval_requests, public.audit_log, public.idempotency_keys from anon, authenticated;

-- Defence in depth: nobody, including the service role, may rewrite history.
revoke update, delete, truncate on public.audit_log, public.consents from service_role;
-- No client policies: audit_log is read and written only by the API (deny by default).

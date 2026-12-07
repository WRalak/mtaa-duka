-- RLS for public.consents — readable copy of statements in infrastructure/supabase/migrations/0001_core.sql. A test checks each still exists there.
alter table public.consents enable row level security;
revoke all on public.profiles, public.user_roles, public.staff_members, public.consents, public.config_values,
  public.approval_requests, public.audit_log, public.idempotency_keys from anon, authenticated;
grant select on public.profiles, public.user_roles, public.consents to authenticated;
create policy consents_own_read on public.consents for select to authenticated using (user_id = auth.uid());

-- Defence in depth: nobody, including the service role, may rewrite history.
revoke update, delete, truncate on public.audit_log, public.consents from service_role;

-- RLS for public.profiles — readable copy of statements in infrastructure/supabase/migrations/0001_core.sql. A test checks each still exists there.
alter table public.profiles enable row level security;
revoke all on public.profiles, public.user_roles, public.staff_members, public.consents, public.config_values,
  public.approval_requests, public.audit_log, public.idempotency_keys from anon, authenticated;
grant select on public.profiles, public.user_roles, public.consents to authenticated;
grant update (full_name, locale, data_saver, sms_updates) on public.profiles to authenticated;
create policy profiles_own_read on public.profiles for select to authenticated using (id = auth.uid());
create policy profiles_own_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

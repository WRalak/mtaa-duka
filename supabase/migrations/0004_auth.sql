-- Slice A: roles in access tokens, staff invitations and activation.

-- Staff lifecycle: invited (no access yet) → active (password + authenticator set) → suspended / deactivated.
alter table public.staff_members drop constraint if exists staff_members_status_check;
alter table public.staff_members alter column status set default 'invited';
alter table public.staff_members
  add constraint staff_members_status_check check (status in ('invited', 'active', 'suspended', 'deactivated')),
  add column if not exists email extensions.citext,
  add column if not exists full_name text,
  add column if not exists invited_by uuid,
  add column if not exists invited_at timestamptz,
  add column if not exists activated_at timestamptz;
create unique index if not exists staff_members_email on public.staff_members (email);

-- Custom access-token hook: Supabase Auth calls this when it issues a token. The API reads
-- app_metadata.app_roles and app_metadata.staff_role. Staff who are not active get no staff role.
create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb language plpgsql stable as $$
declare
  uid uuid := (event ->> 'user_id')::uuid;
  claims jsonb := coalesce(event -> 'claims', '{}'::jsonb);
  roles text[];
  srole text;
begin
  select coalesce(array_agg(r.role::text order by r.role), '{}') into roles from public.user_roles r where r.user_id = uid;
  select s.staff_role::text into srole from public.staff_members s where s.user_id = uid and s.status = 'active';
  if srole is null then roles := array_remove(roles, 'staff'); end if;
  claims := jsonb_set(claims, '{app_metadata}', coalesce(claims -> 'app_metadata', '{}'::jsonb)
    || jsonb_build_object('app_roles', to_jsonb(roles), 'staff_role', to_jsonb(srole)));
  return jsonb_build_object('claims', claims);
end $$;

grant usage on schema public to supabase_auth_admin;
grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin;
revoke execute on function public.custom_access_token_hook(jsonb) from authenticated, anon, public;
grant select on public.user_roles, public.staff_members to supabase_auth_admin;
create policy user_roles_auth_hook_read on public.user_roles for select to supabase_auth_admin using (true);
create policy staff_members_auth_hook_read on public.staff_members for select to supabase_auth_admin using (true);

-- Authenticator resets need a second approver (N-19, pilot assumption).
alter type public.approval_action add value if not exists 'staff.mfa_reset';

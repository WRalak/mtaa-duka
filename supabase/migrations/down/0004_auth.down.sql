drop policy if exists staff_members_auth_hook_read on public.staff_members;
drop policy if exists user_roles_auth_hook_read on public.user_roles;
drop function if exists public.custom_access_token_hook(jsonb);
drop index if exists public.staff_members_email;
alter table public.staff_members drop column if exists activated_at, drop column if exists invited_at,
  drop column if exists invited_by, drop column if exists full_name, drop column if exists email;
alter table public.staff_members drop constraint if exists staff_members_status_check;
alter table public.staff_members add constraint staff_members_status_check check (status in ('active', 'suspended', 'deactivated'));
alter table public.staff_members alter column status set default 'active';

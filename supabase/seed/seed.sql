-- DEV ONLY (supabase db reset). Synthetic people; never load into staging or production.
-- Pilot configuration is NOT here: it is a migration (0002_pilot_config.sql) because every environment needs it.
insert into auth.users (id, email, phone) values
  ('00000000-0000-4000-8000-000000000001', 'super.admin@example.test', null),
  ('00000000-0000-4000-8000-000000000002', 'finance.one@example.test', null),
  ('00000000-0000-4000-8000-000000000003', 'finance.two@example.test', null),
  ('00000000-0000-4000-8000-000000000004', null, '+254700000004')
on conflict do nothing;
insert into public.staff_members (user_id, staff_role, region_scope) values
  ('00000000-0000-4000-8000-000000000001', 'super_admin', 'all'),
  ('00000000-0000-4000-8000-000000000002', 'finance_manager', 'all'),
  ('00000000-0000-4000-8000-000000000003', 'finance_manager', 'all')
on conflict do nothing;
insert into public.user_roles (user_id, role) values
  ('00000000-0000-4000-8000-000000000001', 'staff'), ('00000000-0000-4000-8000-000000000002', 'staff'),
  ('00000000-0000-4000-8000-000000000003', 'staff'), ('00000000-0000-4000-8000-000000000004', 'customer')
on conflict do nothing;
insert into public.profiles (id, phone_e164, full_name) values
  ('00000000-0000-4000-8000-000000000004', '+254700000004', 'Test Customer')
on conflict do nothing;

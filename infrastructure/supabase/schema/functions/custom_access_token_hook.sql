-- Readable copy of a function defined in infrastructure/supabase/migrations. Edit the migration; a test checks they match.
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

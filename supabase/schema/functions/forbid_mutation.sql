-- Readable copy of a function defined in infrastructure/supabase/migrations. Edit the migration; a test checks they match.
create or replace function app.forbid_mutation() returns trigger language plpgsql as $$
begin
  raise exception 'append-only table %: % is not allowed', tg_table_name, tg_op using errcode = 'P0001';
end $$;

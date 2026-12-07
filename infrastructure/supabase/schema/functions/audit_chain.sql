-- Readable copy of a function defined in infrastructure/supabase/migrations. Edit the migration; a test checks they match.
create or replace function app.audit_chain() returns trigger language plpgsql as $$
begin
  -- Serialise appends so every row links to exactly one predecessor.
  perform pg_advisory_xact_lock(hashtext('public.audit_log.chain'));
  select hash into new.prev_hash from public.audit_log order by id desc limit 1;
  new.hash := app.audit_row_digest(new);
  return new;
end $$;

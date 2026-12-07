-- Readable copy of a function defined in infrastructure/supabase/migrations. Edit the migration; a test checks they match.
create or replace function app.approval_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then raise exception 'approval requests cannot be deleted' using errcode = 'P0001'; end if;
  if old.status in ('approved', 'rejected', 'cancelled') then
    raise exception 'approval % is already %', old.ref, old.status using errcode = 'P0001';
  end if;
  if new.payload is distinct from old.payload or new.action <> old.action or new.requested_by <> old.requested_by
     or new.reason <> old.reason or new.ref <> old.ref then
    raise exception 'approval request content is immutable' using errcode = 'P0001';
  end if;
  return new;
end $$;

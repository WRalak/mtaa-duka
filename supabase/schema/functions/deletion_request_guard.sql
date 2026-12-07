create or replace function app.deletion_request_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then raise exception 'deletion requests are records and cannot be deleted' using errcode = 'P0001'; end if;
  if old.status in ('cancelled', 'completed') then
    raise exception 'deletion request is already %', old.status using errcode = 'P0001';
  end if;
  if new.user_id <> old.user_id or new.requested_at <> old.requested_at or new.scheduled_for <> old.scheduled_for then
    raise exception 'deletion request dates and owner are immutable' using errcode = 'P0001';
  end if;
  return new;
end $$;

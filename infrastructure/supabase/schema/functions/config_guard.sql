-- Readable copy of a function defined in infrastructure/supabase/migrations. Edit the migration; a test checks they match.
create or replace function app.config_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    if old.status in ('published', 'superseded') then raise exception 'published config is history and cannot be deleted' using errcode = 'P0001'; end if;
    return old;
  end if;
  if old.status in ('published', 'superseded') then
    if old.status = 'published' and new.status = 'superseded'
       and new.value = old.value and new.key = old.key and new.version = old.version then
      return new;
    end if;
    raise exception 'published config is immutable; create a new version' using errcode = 'P0001';
  end if;
  return new;
end $$;

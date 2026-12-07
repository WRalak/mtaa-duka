-- Readable copy of a function defined in infrastructure/supabase/migrations. Edit the migration; a test checks they match.
create or replace function app.audit_row_digest(r public.audit_log) returns text language sql immutable as $$
  select encode(extensions.digest(
    coalesce(r.prev_hash, '') || '|' || to_char(r.at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US') || '|' ||
    coalesce(r.actor_id::text, '') || '|' || r.actor_kind::text || '|' || coalesce(r.actor_role, '') || '|' ||
    r.action || '|' || r.action_group || '|' || coalesce(r.account_type, '') || '|' || coalesce(r.account_id, '') || '|' ||
    coalesce(r.transaction_type, '') || '|' || coalesce(r.transaction_ref, '') || '|' ||
    coalesce(r.before::text, '') || '|' || coalesce(r.after::text, '') || '|' || coalesce(r.approval_ref, '') || '|' ||
    coalesce(r.request_id, ''), 'sha256'), 'hex')
$$;

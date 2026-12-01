-- Reverses 20261201000100_foundation.sql. Destroys the audit log: never run against production.
drop table if exists public.idempotency_keys, public.audit_log, public.approval_requests, public.config_values,
  public.consents, public.staff_members, public.user_roles, public.profiles cascade;
drop sequence if exists public.approval_ref_seq;
drop function if exists app.audit_chain(), app.audit_row_digest(public.audit_log), app.approval_guard(), app.config_guard(),
  app.touch_updated_at(), app.forbid_mutation();
drop type if exists public.actor_kind, public.approval_action, public.approval_status, public.staff_role, public.app_role;
drop schema if exists app;

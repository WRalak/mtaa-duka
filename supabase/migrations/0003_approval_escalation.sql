-- Approval escalation as a database function so the worker and the API share one implementation.
-- Past-due pending requests move to Super admins. Nothing is approved, executed or released (D-5, D-6).
create or replace function public.escalate_overdue_approvals(p_now timestamptz default now())
returns setof text language plpgsql security invoker as $$
declare r record;
begin
  for r in
    update public.approval_requests set status = 'escalated', escalated_at = p_now
     where status = 'pending' and due_at <= p_now
     returning ref
  loop
    insert into public.audit_log (actor_id, actor_kind, action, action_group, transaction_type, transaction_ref, after, approval_ref)
    values (null, 'system', 'approval.escalated', 'holds_and_approvals', 'approval', r.ref,
            jsonb_build_object('status', 'escalated', 'to', 'super_admin'), r.ref);
    return next r.ref;
  end loop;
end $$;
revoke all on function public.escalate_overdue_approvals(timestamptz) from public, anon, authenticated;

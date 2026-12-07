-- Emergency only. Enum values added in 0005 cannot be removed from public.approval_action; they stay unused.
drop table if exists public.app_release_policies;
drop table if exists public.data_export_requests;
drop trigger if exists deletion_request_guard on public.account_deletion_requests;
drop table if exists public.account_deletion_requests;
drop function if exists app.deletion_request_guard();
drop table if exists public.service_area_waitlist;
drop table if exists public.service_areas;
drop table if exists public.cities;

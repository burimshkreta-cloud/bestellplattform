-- Helper functions are only needed by signed-in users and RLS policies.
revoke execute on function public.is_platform_admin() from public, anon;
revoke execute on function public.has_role(uuid, public.member_role[]) from public, anon;
revoke execute on function public.my_membership_id(uuid) from public, anon;
grant execute on function public.is_platform_admin() to authenticated, service_role;
grant execute on function public.has_role(uuid, public.member_role[]) to authenticated, service_role;
grant execute on function public.my_membership_id(uuid) to authenticated, service_role;

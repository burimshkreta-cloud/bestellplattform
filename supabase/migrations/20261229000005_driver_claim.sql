-- Drivers may take an unassigned delivery themselves.
create or replace function public.assign_driver(p_order uuid, p_driver uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare o public.orders; me uuid;
begin
  select * into o from public.orders where id = p_order;
  if o.id is null then raise exception 'Bestellung nicht gefunden'; end if;
  me := public.my_membership_id(o.restaurant_id);
  if not public.has_role(o.restaurant_id, '{owner,manager,staff}') then
    if not (public.has_role(o.restaurant_id, '{driver}') and p_driver = me and o.driver_id is null) then
      raise exception 'Keine Berechtigung';
    end if;
  end if;
  if p_driver is not null and not exists (select 1 from public.memberships where id = p_driver and restaurant_id = o.restaurant_id) then
    raise exception 'Fahrer gehört nicht zu diesem Restaurant';
  end if;
  update public.orders set driver_id = p_driver where id = p_order;
end $$;

-- Helper functions, order functions, row level security.

-- Access helpers ------------------------------------------------------------------
create or replace function public.is_platform_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.platform_admins where user_id = (select auth.uid()));
$$;

create or replace function public.has_role(rid uuid, roles public.member_role[] default null) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_platform_admin() or exists (
    select 1 from public.memberships m
    where m.user_id = (select auth.uid()) and m.restaurant_id = rid
      and (roles is null or m.role = any(roles))
  );
$$;

create or replace function public.my_membership_id(rid uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.memberships where user_id = (select auth.uid()) and restaurant_id = rid;
$$;

-- Owners may not change billing / identity columns themselves.
create or replace function public.protect_restaurant_columns() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('postgres','service_role','supabase_admin') or public.is_platform_admin() then
    return new;
  end if;
  if new.status is distinct from old.status
     or new.slug is distinct from old.slug
     or new.trial_ends_at is distinct from old.trial_ends_at
     or new.stripe_account_id is distinct from old.stripe_account_id
     or new.stripe_charges_enabled is distinct from old.stripe_charges_enabled
     or new.custom_domain is distinct from old.custom_domain
     or new.display_token is distinct from old.display_token then
    raise exception 'Diese Felder können nur von der Plattform geändert werden';
  end if;
  return new;
end $$;
create trigger restaurants_protect before update on public.restaurants
for each row execute function public.protect_restaurant_columns();

-- Order creation (server only, prices are computed on the server) ---------------
create or replace function public.create_order(p jsonb) returns public.orders
language plpgsql security definer set search_path = '' as $$
declare
  rid uuid := (p->>'restaurant_id')::uuid;
  tz text;
  bday date;
  num int;
  cust uuid;
  o public.orders;
  it jsonb;
  i int := 0;
begin
  if p ? 'idempotency_key' and p->>'idempotency_key' is not null then
    select * into o from public.orders where idempotency_key = p->>'idempotency_key';
    if found then return o; end if;
  end if;

  select timezone into tz from public.restaurants where id = rid;
  if tz is null then raise exception 'restaurant not found'; end if;
  bday := (now() at time zone tz)::date;

  insert into public.order_counters (restaurant_id, day, last) values (rid, bday, 1)
  on conflict (restaurant_id, day) do update set last = public.order_counters.last + 1
  returning last into num;

  if coalesce(p#>>'{customer,phone}','') <> '' then
    insert into public.customers (restaurant_id, phone, name, email, last_street, last_zip, last_city, last_zone_id, order_count, last_order_at)
    values (rid, p#>>'{customer,phone}', nullif(p#>>'{customer,name}',''), nullif(p#>>'{customer,email}',''),
            nullif(p#>>'{delivery,street}',''), nullif(p#>>'{delivery,zip}',''), nullif(p#>>'{delivery,city}',''),
            nullif(p#>>'{delivery,zone_id}','')::uuid, 1, now())
    on conflict (restaurant_id, phone) do update set
      name = coalesce(excluded.name, public.customers.name),
      email = coalesce(excluded.email, public.customers.email),
      last_street = coalesce(excluded.last_street, public.customers.last_street),
      last_zip = coalesce(excluded.last_zip, public.customers.last_zip),
      last_city = coalesce(excluded.last_city, public.customers.last_city),
      last_zone_id = coalesce(excluded.last_zone_id, public.customers.last_zone_id),
      order_count = public.customers.order_count + 1,
      last_order_at = now()
    returning id into cust;
  end if;

  insert into public.orders (
    restaurant_id, number, business_day, source, fulfillment, status, scheduled_for, promised_at,
    received_at, accepted_at, customer_id, customer_name, customer_phone, customer_email,
    delivery_street, delivery_zip, delivery_city, zone_id, note, payment_method, payment_status,
    subtotal_cents, delivery_fee_cents, total_cents, idempotency_key, created_by
  ) values (
    rid, num, bday, (p->>'source')::public.order_source, (p->>'fulfillment')::public.fulfillment,
    (p->>'status')::public.order_status, nullif(p->>'scheduled_for','')::timestamptz, nullif(p->>'promised_at','')::timestamptz,
    case when p->>'status' in ('received','accepted') then now() end,
    case when p->>'status' = 'accepted' then now() end,
    cust, nullif(p#>>'{customer,name}',''), nullif(p#>>'{customer,phone}',''), nullif(p#>>'{customer,email}',''),
    nullif(p#>>'{delivery,street}',''), nullif(p#>>'{delivery,zip}',''), nullif(p#>>'{delivery,city}',''),
    nullif(p#>>'{delivery,zone_id}','')::uuid, nullif(p->>'note',''),
    (p->>'payment_method')::public.payment_method, coalesce(p->>'payment_status','open')::public.payment_status,
    (p->>'subtotal_cents')::int, coalesce((p->>'delivery_fee_cents')::int,0), (p->>'total_cents')::int,
    nullif(p->>'idempotency_key',''), nullif(p->>'created_by','')::uuid
  ) returning * into o;

  for it in select * from jsonb_array_elements(p->'items') loop
    insert into public.order_items (order_id, restaurant_id, menu_item_id, number, name, category_name, counts_toward_minimum,
      unit_price_cents, quantity, station, note, modifiers, sort)
    values (o.id, rid, nullif(it->>'menu_item_id','')::uuid, it->>'number', it->>'name', it->>'category_name',
      coalesce((it->>'counts_toward_minimum')::boolean, true), (it->>'unit_price_cents')::int, (it->>'quantity')::int,
      (it->>'station')::public.station, nullif(it->>'note',''), coalesce(it->'modifiers','[]'::jsonb), i);
    i := i + 1;
  end loop;

  insert into public.order_events (order_id, restaurant_id, from_status, to_status, actor, meta)
  values (o.id, rid, null, o.status, nullif(p->>'created_by','')::uuid, jsonb_build_object('source', o.source));
  return o;
end $$;
revoke all on function public.create_order(jsonb) from public, anon, authenticated;
grant execute on function public.create_order(jsonb) to service_role;

-- Status changes ------------------------------------------------------------------
create or replace function public.transition_order(p_order uuid, p_to public.order_status, p_meta jsonb default '{}')
returns public.orders
language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
  allowed boolean;
  staff_roles public.member_role[] := '{owner,manager,staff}';
  mins int;
  -- anon cannot execute this function, so a missing auth.uid() means service role or pg_cron
  is_service boolean := (select auth.uid()) is null;
begin
  select * into o from public.orders where id = p_order for update;
  if not found then raise exception 'Bestellung nicht gefunden'; end if;

  allowed := case
    when o.status = 'awaiting_payment' and p_to in ('received','cancelled') then is_service
    when o.status = 'received' and p_to in ('accepted','rejected','cancelled') then true
    when o.status = 'accepted' and p_to in ('ready','cancelled') then true
    when o.status = 'ready' and p_to = 'out_for_delivery' then o.fulfillment = 'delivery'
    when o.status = 'ready' and p_to in ('completed','cancelled') then true
    when o.status = 'out_for_delivery' and p_to in ('completed','cancelled') then true
    else false end;
  if not allowed then
    raise exception 'Statuswechsel von % nach % ist nicht erlaubt', o.status, p_to;
  end if;

  if not is_service then
    if p_to in ('accepted','rejected','cancelled') and not public.has_role(o.restaurant_id, staff_roles) then
      raise exception 'Keine Berechtigung';
    elsif p_to = 'ready' and not public.has_role(o.restaurant_id, '{owner,manager,staff,kitchen}') then
      raise exception 'Keine Berechtigung';
    elsif p_to in ('out_for_delivery','completed') and not (
      public.has_role(o.restaurant_id, staff_roles)
      or (public.has_role(o.restaurant_id, '{driver}') and o.driver_id = public.my_membership_id(o.restaurant_id))
      or (p_to = 'completed' and o.fulfillment <> 'delivery' and public.has_role(o.restaurant_id, '{kitchen}'))
    ) then
      raise exception 'Keine Berechtigung';
    end if;
  end if;

  if p_to = 'accepted' then
    mins := coalesce((p_meta->>'minutes')::int, 20);
    o.accepted_at := now();
    o.promised_at := greatest(now() + make_interval(mins => mins), coalesce(o.scheduled_for, now()));
  elsif p_to = 'received' then
    o.received_at := now();
  elsif p_to = 'ready' then
    o.ready_at := now();
  elsif p_to = 'out_for_delivery' then
    o.out_for_delivery_at := now();
  elsif p_to = 'completed' then
    o.completed_at := now();
    if o.payment_method <> 'online' and coalesce((p_meta->>'paid')::boolean, false) then
      o.payment_status := 'paid';
    end if;
  elsif p_to in ('rejected','cancelled') then
    o.cancelled_at := now();
    o.cancel_reason := nullif(p_meta->>'reason','');
    if o.payment_status = 'paid' and o.payment_method = 'online' then
      o.payment_status := 'refund_due';
    end if;
  end if;

  insert into public.order_events (order_id, restaurant_id, from_status, to_status, actor, meta)
  values (o.id, o.restaurant_id, o.status, p_to, (select auth.uid()), p_meta);

  update public.orders set
    status = p_to, accepted_at = o.accepted_at, promised_at = o.promised_at, received_at = o.received_at,
    ready_at = o.ready_at, out_for_delivery_at = o.out_for_delivery_at, completed_at = o.completed_at,
    cancelled_at = o.cancelled_at, cancel_reason = o.cancel_reason, payment_status = o.payment_status
  where id = o.id returning * into o;
  return o;
end $$;
revoke all on function public.transition_order(uuid, public.order_status, jsonb) from public, anon;
grant execute on function public.transition_order(uuid, public.order_status, jsonb) to authenticated, service_role;

create or replace function public.set_item_done(p_item uuid, p_done boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare rid uuid;
begin
  select restaurant_id into rid from public.order_items where id = p_item;
  if rid is null or not public.has_role(rid, '{owner,manager,staff,kitchen}') then raise exception 'Keine Berechtigung'; end if;
  update public.order_items set done_at = case when p_done then now() end where id = p_item;
end $$;
revoke all on function public.set_item_done(uuid, boolean) from public, anon;
grant execute on function public.set_item_done(uuid, boolean) to authenticated;

create or replace function public.set_station_done(p_order uuid, p_station public.station) returns void
language plpgsql security definer set search_path = '' as $$
declare rid uuid;
begin
  select restaurant_id into rid from public.orders where id = p_order;
  if rid is null or not public.has_role(rid, '{owner,manager,staff,kitchen}') then raise exception 'Keine Berechtigung'; end if;
  update public.order_items set done_at = coalesce(done_at, now()) where order_id = p_order and station = p_station;
end $$;
revoke all on function public.set_station_done(uuid, public.station) from public, anon;
grant execute on function public.set_station_done(uuid, public.station) to authenticated;

create or replace function public.assign_driver(p_order uuid, p_driver uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare rid uuid;
begin
  select restaurant_id into rid from public.orders where id = p_order;
  if rid is null or not public.has_role(rid, '{owner,manager,staff}') then raise exception 'Keine Berechtigung'; end if;
  if p_driver is not null and not exists (select 1 from public.memberships where id = p_driver and restaurant_id = rid and role in ('driver','owner','manager','staff')) then
    raise exception 'Fahrer gehört nicht zu diesem Restaurant';
  end if;
  update public.orders set driver_id = p_driver where id = p_order;
end $$;
revoke all on function public.assign_driver(uuid, uuid) from public, anon;
grant execute on function public.assign_driver(uuid, uuid) to authenticated;

create or replace function public.mark_paid(p_order uuid, p_paid boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare o public.orders;
begin
  select * into o from public.orders where id = p_order;
  if o.id is null or not (public.has_role(o.restaurant_id, '{owner,manager,staff}')
     or (public.has_role(o.restaurant_id, '{driver}') and o.driver_id = public.my_membership_id(o.restaurant_id))) then
    raise exception 'Keine Berechtigung';
  end if;
  if o.payment_method = 'online' then raise exception 'Online-Zahlungen werden automatisch verbucht'; end if;
  update public.orders set payment_status = case when p_paid then 'paid'::public.payment_status else 'open' end where id = p_order;
end $$;
revoke all on function public.mark_paid(uuid, boolean) from public, anon;
grant execute on function public.mark_paid(uuid, boolean) to authenticated;

create or replace function public.set_item_available(p_item uuid, p_available boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare rid uuid;
begin
  select restaurant_id into rid from public.menu_items where id = p_item;
  if rid is null or not public.has_role(rid, '{owner,manager,staff}') then raise exception 'Keine Berechtigung'; end if;
  update public.menu_items set is_available = p_available where id = p_item;
end $$;
revoke all on function public.set_item_available(uuid, boolean) from public, anon;
grant execute on function public.set_item_available(uuid, boolean) to authenticated;

create or replace function public.set_accepting_orders(p_restaurant uuid, p_accepting boolean, p_minutes int default null, p_reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role(p_restaurant, '{owner,manager,staff}') then raise exception 'Keine Berechtigung'; end if;
  update public.restaurants set accepting_orders = p_accepting,
    pause_until = case when not p_accepting and p_minutes is not null then now() + make_interval(mins => p_minutes) end,
    pause_reason = case when not p_accepting then p_reason end
  where id = p_restaurant;
end $$;
revoke all on function public.set_accepting_orders(uuid, boolean, int, text) from public, anon;
grant execute on function public.set_accepting_orders(uuid, boolean, int, text) to authenticated;

-- Auto-reject stale online orders and lift expired pauses (run every minute by pg_cron)
create or replace function public.housekeeping() returns void
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  for r in
    select o.id from public.orders o join public.restaurants x on x.id = o.restaurant_id
    where o.status = 'received' and o.received_at < now() - make_interval(mins => x.auto_reject_minutes)
  loop
    perform public.transition_order(r.id, 'rejected', '{"reason":"Nicht rechtzeitig angenommen","auto":true}');
  end loop;
  -- unpaid online checkouts older than 30 minutes
  for r in select id from public.orders where status = 'awaiting_payment' and created_at < now() - interval '30 minutes' loop
    perform public.transition_order(r.id, 'cancelled', '{"reason":"Zahlung nicht abgeschlossen","auto":true}');
  end loop;
  update public.restaurants set accepting_orders = true, pause_until = null, pause_reason = null
  where accepting_orders = false and pause_until is not null and pause_until < now();
  delete from public.rate_hits where at < now() - interval '1 day';
end $$;
revoke all on function public.housekeeping() from public, anon, authenticated;
grant execute on function public.housekeeping() to service_role;

-- Row level security ----------------------------------------------------------------
alter table public.restaurants enable row level security;
alter table public.platform_admins enable row level security;
alter table public.memberships enable row level security;
alter table public.opening_hours enable row level security;
alter table public.closures enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.menu_categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.modifier_groups enable row level security;
alter table public.modifier_options enable row level security;
alter table public.item_modifier_groups enable row level security;
alter table public.customers enable row level security;
alter table public.order_counters enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;
alter table public.driver_positions enable row level security;
alter table public.subscriptions enable row level security;
alter table public.audit_log enable row level security;
alter table public.stripe_events enable row level security;
alter table public.rate_hits enable row level security;

create policy "members read" on public.restaurants for select to authenticated using (public.has_role(id));
create policy "owner manager update" on public.restaurants for update to authenticated
  using (public.has_role(id, '{owner,manager}')) with check (public.has_role(id, '{owner,manager}'));

create policy "self read" on public.platform_admins for select to authenticated using (user_id = (select auth.uid()));

create policy "members read team" on public.memberships for select to authenticated using (public.has_role(restaurant_id));

-- Menu and settings: everyone in the restaurant reads, owner/manager write
do $$
declare t text;
begin
  foreach t in array array['opening_hours','closures','delivery_zones','menu_categories','menu_items','modifier_groups','modifier_options','item_modifier_groups'] loop
    execute format('create policy "members read" on public.%I for select to authenticated using (public.has_role(restaurant_id))', t);
    execute format('create policy "managers insert" on public.%I for insert to authenticated with check (public.has_role(restaurant_id, ''{owner,manager}''))', t);
    execute format('create policy "managers update" on public.%I for update to authenticated using (public.has_role(restaurant_id, ''{owner,manager}'')) with check (public.has_role(restaurant_id, ''{owner,manager}''))', t);
    execute format('create policy "managers delete" on public.%I for delete to authenticated using (public.has_role(restaurant_id, ''{owner,manager}''))', t);
  end loop;
end $$;

create policy "staff read" on public.customers for select to authenticated using (public.has_role(restaurant_id, '{owner,manager,staff}'));
create policy "managers update" on public.customers for update to authenticated
  using (public.has_role(restaurant_id, '{owner,manager}')) with check (public.has_role(restaurant_id, '{owner,manager}'));
create policy "managers delete" on public.customers for delete to authenticated using (public.has_role(restaurant_id, '{owner,manager}'));

-- Drivers only see their own tours plus deliveries waiting for a driver
create policy "members read orders" on public.orders for select to authenticated using (
  public.has_role(restaurant_id, '{owner,manager,staff,kitchen}')
  or (public.has_role(restaurant_id, '{driver}') and (
        driver_id = public.my_membership_id(restaurant_id)
        or (fulfillment = 'delivery' and status = 'ready' and driver_id is null)))
);
create policy "members read items" on public.order_items for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id)
);
create policy "managers read events" on public.order_events for select to authenticated using (public.has_role(restaurant_id, '{owner,manager,staff}'));

create policy "drivers write own position" on public.driver_positions for insert to authenticated
  with check (user_id = (select auth.uid()) and public.has_role(restaurant_id, '{driver,owner,manager,staff}'));
create policy "drivers update own position" on public.driver_positions for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "staff read positions" on public.driver_positions for select to authenticated
  using (public.has_role(restaurant_id, '{owner,manager,staff}') or user_id = (select auth.uid()));

create policy "owner reads subscription" on public.subscriptions for select to authenticated using (public.has_role(restaurant_id, '{owner}'));
create policy "managers read audit" on public.audit_log for select to authenticated using (public.has_role(restaurant_id, '{owner,manager}'));
-- order_counters, stripe_events, rate_hits: no policies = server only

-- Realtime for the dashboard -----------------------------------------------------------
alter publication supabase_realtime add table public.orders, public.order_items, public.menu_items, public.driver_positions, public.restaurants;

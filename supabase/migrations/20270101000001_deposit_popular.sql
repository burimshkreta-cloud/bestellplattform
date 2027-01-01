-- Pfand (deposit) and unit price (Grundpreis) for drinks, "Beliebt" flag.
alter table public.menu_items
  add column deposit_cents int not null default 0 check (deposit_cents >= 0),
  add column deposit_type text check (deposit_type in ('einweg','mehrweg')),
  add column content_amount numeric(8,3) check (content_amount > 0),
  add column content_unit text check (content_unit in ('l','kg')),
  add column is_popular boolean not null default false;

alter table public.order_items add column deposit_cents int not null default 0 check (deposit_cents >= 0);
alter table public.orders add column deposit_cents int not null default 0 check (deposit_cents >= 0);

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
    subtotal_cents, delivery_fee_cents, deposit_cents, total_cents, idempotency_key, created_by
  ) values (
    rid, num, bday, (p->>'source')::public.order_source, (p->>'fulfillment')::public.fulfillment,
    (p->>'status')::public.order_status, nullif(p->>'scheduled_for','')::timestamptz, nullif(p->>'promised_at','')::timestamptz,
    case when p->>'status' in ('received','accepted') then now() end,
    case when p->>'status' = 'accepted' then now() end,
    cust, nullif(p#>>'{customer,name}',''), nullif(p#>>'{customer,phone}',''), nullif(p#>>'{customer,email}',''),
    nullif(p#>>'{delivery,street}',''), nullif(p#>>'{delivery,zip}',''), nullif(p#>>'{delivery,city}',''),
    nullif(p#>>'{delivery,zone_id}','')::uuid, nullif(p->>'note',''),
    (p->>'payment_method')::public.payment_method, coalesce(p->>'payment_status','open')::public.payment_status,
    (p->>'subtotal_cents')::int, coalesce((p->>'delivery_fee_cents')::int,0), coalesce((p->>'deposit_cents')::int,0), (p->>'total_cents')::int,
    nullif(p->>'idempotency_key',''), nullif(p->>'created_by','')::uuid
  ) returning * into o;

  for it in select * from jsonb_array_elements(p->'items') loop
    insert into public.order_items (order_id, restaurant_id, menu_item_id, number, name, category_name, counts_toward_minimum,
      unit_price_cents, deposit_cents, quantity, station, note, modifiers, sort)
    values (o.id, rid, nullif(it->>'menu_item_id','')::uuid, it->>'number', it->>'name', it->>'category_name',
      coalesce((it->>'counts_toward_minimum')::boolean, true), (it->>'unit_price_cents')::int, coalesce((it->>'deposit_cents')::int,0), (it->>'quantity')::int,
      (it->>'station')::public.station, nullif(it->>'note',''), coalesce(it->'modifiers','[]'::jsonb), i);
    i := i + 1;
  end loop;

  insert into public.order_events (order_id, restaurant_id, from_status, to_status, actor, meta)
  values (o.id, rid, null, o.status, nullif(p->>'created_by','')::uuid, jsonb_build_object('source', o.source));
  return o;
end $$;
revoke all on function public.create_order(jsonb) from public, anon, authenticated;
grant execute on function public.create_order(jsonb) to service_role;

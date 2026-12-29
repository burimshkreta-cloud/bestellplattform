// Writes supabase/seed/bodrum.sql as one compact statement: a JSON document plus a DO block.
// Idempotent: replaces the restaurant with slug "bodrum".
import fs from 'node:fs';
import vm from 'node:vm';
const src = fs.readFileSync(new URL('../referenz/data.js', import.meta.url), 'utf8');
const ctx = {};
vm.runInNewContext(src.slice(0, src.indexOf('const KEY=')) + ';this.out={CATS,STATION,NO_MIN,G,MT,DEFAULT_MENU,ZONES,FEE};', ctx);
const { CATS, STATION, NO_MIN, G, MT, DEFAULT_MENU, ZONES, FEE } = ctx.out;
const st = s => ({ grill: 'grill', pizza: 'pizza', kueche: 'kitchen', theke: 'counter' })[s] || 'kitchen';
const c = e => Math.round(e * 100);
const doc = {
  z: ZONES.map(z => [z.ort, c(z.min)]), fee: c(FEE),
  g: Object.entries(G).map(([k, g]) => [k, k === 'party' ? '4 Zutaten inklusive' : g.label, g.one ? 'single' : g.neg ? 'remove' : 'multi', k === 'party' ? 4 : 0,
      g.opts.map(([n, p]) => [n, k === 'party' ? 50 : c(p), !!(g.one && g.def === n)])]),
  c: CATS.map(x => [x, st(STATION[x]), !NO_MIN.includes(x)]),
  i: DEFAULT_MENU.map(p => [p.no, CATS.indexOf(p.cat), p.name, p.desc || '', c(p.price), MT[p.mods] || []]),
};
const json = JSON.stringify(doc).replace(/'/g, "''");
const sql = `do $seed$
declare d jsonb := '${json}'; r uuid; e jsonb; o jsonb; gid uuid; cid uuid; iid uuid; gmap jsonb := '{}'; cats uuid[] := '{}'; n int := 0; k text; wd int;
begin
delete from public.restaurants where slug = 'bodrum';
insert into public.restaurants (slug, name, legal_name, street, zip, city, phone, brand_color, setup_complete, impressum)
values ('bodrum','Bodrum Grill-House','Bodrum Grill-House (Inhaber bitte eintragen)','Kölner Str. 52','53894','Mechernich-Kommern','02443 90 21 38','#9bbd2a',true,
E'Bodrum Grill-House\\nKölner Str. 52\\n53894 Mechernich-Kommern\\nTelefon: 02443 90 21 38\\n\\nInhaber: (bitte eintragen)\\nUSt-IdNr.: (bitte eintragen)') returning id into r;
foreach wd in array array[0,1,3,4,5,6] loop
  insert into public.opening_hours (restaurant_id, kind, weekday, opens, closes) values (r,'pickup',wd,'11:30','22:00'),(r,'delivery',wd,'12:00','21:30');
end loop;
for e in select * from jsonb_array_elements(d->'z') loop
  insert into public.delivery_zones (restaurant_id, name, min_order_cents, fee_cents, sort) values (r, e->>0, (e->>1)::int, (d->>'fee')::int, n); n := n + 1;
end loop;
n := 0;
for e in select * from jsonb_array_elements(d->'g') loop
  insert into public.modifier_groups (restaurant_id, name, internal_name, kind, min_select, max_select, free_selections, sort)
  values (r, e->>1, e->>0, (e->>2)::public.modifier_kind, case when e->>2='single' then 1 else 0 end, case when e->>2='single' then 1 end, (e->>3)::int, n) returning id into gid;
  gmap := gmap || jsonb_build_object(e->>0, gid); n := n + 1;
  insert into public.modifier_options (restaurant_id, group_id, name, price_cents, is_default, sort)
  select r, gid, x.v->>0, (x.v->>1)::int, (x.v->>2)::boolean, x.ord - 1 from jsonb_array_elements(e->4) with ordinality x(v, ord);
end loop;
n := 0;
for e in select * from jsonb_array_elements(d->'c') loop
  insert into public.menu_categories (restaurant_id, name, station, counts_toward_minimum, sort) values (r, e->>0, (e->>1)::public.station, (e->>2)::boolean, n) returning id into cid;
  cats := cats || cid; n := n + 1;
end loop;
n := 0;
for e in select * from jsonb_array_elements(d->'i') loop
  insert into public.menu_items (restaurant_id, category_id, number, name, description, price_cents, available_for, sort)
  values (r, cats[(e->>1)::int + 1], e->>0, e->>2, nullif(e->>3,''), (e->>4)::int,
    case when e->>0 = '144' then '{pickup,delivery}'::public.fulfillment[] else '{pickup,delivery,dine_in}'::public.fulfillment[] end, n) returning id into iid;
  n := n + 1;
  insert into public.item_modifier_groups (item_id, group_id, restaurant_id, sort)
  select iid, (gmap->>(x.v #>> '{}'))::uuid, r, x.ord - 1 from jsonb_array_elements(e->5) with ordinality x(v, ord);
end loop;
end $seed$;`;
fs.mkdirSync(new URL('../supabase/seed/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../supabase/seed/bodrum.sql', import.meta.url), sql + '\n');
console.log(sql.length);

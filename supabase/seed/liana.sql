-- Speisekarte "Bäckerei & Grill Liana" (Euskirchen), aus Lieferando-Screenshots (Dez 2026).
-- Normalpreise (ohne Lieferando-Rabatt). Ersetzt die komplette Karte von slug 'liana-backerei'.
do $$
declare r uuid; n int := 0; cat text; c uuid; g uuid; it uuid;
  cats text[] := array['Burek','Cevapcici & Grill','Burger','Pizza','Desserts & Süßspeisen','Snacks & Brot','Kalte Getränke'];
begin
  select id into r from public.restaurants where slug = 'liana-backerei';
  if r is null then raise exception 'Restaurant liana-backerei nicht gefunden'; end if;
  update public.restaurants set name = 'Bäckerei & Grill Liana', street = 'Berliner Straße 46', zip = '53879', city = 'Euskirchen' where id = r;
  delete from public.item_modifier_groups where restaurant_id = r;
  delete from public.modifier_groups where restaurant_id = r;
  delete from public.menu_items where restaurant_id = r;
  delete from public.menu_categories where restaurant_id = r;
  foreach cat in array cats loop
    insert into public.menu_categories (restaurant_id, name, station, counts_toward_minimum, sort)
    values (r, cat, (case when cat = 'Pizza' then 'pizza' when cat in ('Cevapcici & Grill','Burger') then 'grill' when cat = 'Burek' then 'kitchen' else 'counter' end)::public.station, cat <> 'Kalte Getränke', n)
    returning id into c;
    n := n + 1;
    if cat = 'Burek' then
      insert into public.menu_items (restaurant_id, category_id, number, name, description, price_cents, sort) values
        (r,c,'1','Burek mit Hackfleisch','Mit gewürztem Hackfleisch',500,0),
        (r,c,'2','Burek mit Kartoffeln','Mit gewürzter Kartoffelfüllung · vegetarisch',500,1),
        (r,c,'3','Burek mit Käse','Mit cremiger Käsefüllung · vegetarisch',500,2),
        (r,c,'4','Burek mit Spinat','Mit Spinatfüllung · vegetarisch',500,3),
        (r,c,'5','Familien-Burek mit Fleisch','Ganzer Burek, 4 Stück für 4 Personen',1900,4),
        (r,c,'6','Familien-Burek mit Käse','Ganzer Burek, 4 Stück für 4 Personen · vegetarisch',1900,5),
        (r,c,'7','Familien-Burek mit Spinat','Ganzer Burek, 4 Stück für 4 Personen · vegetarisch',1900,6),
        (r,c,'8','Familien-Burek mit Kartoffeln','Ganzer Burek, 4 Stück für 4 Personen · vegetarisch',1900,7);
    elsif cat = 'Cevapcici & Grill' then
      insert into public.menu_items (restaurant_id, category_id, number, name, description, price_cents, sort) values
        (r,c,'10','5 Cevapcici mit Salat und Brot','Frisch gegrillt',700,0),
        (r,c,'11','5 Cevapcici mit Kajmak und Brot','Frisch gegrillt, mit Kajmak',800,1),
        (r,c,'12','7 Cevapcici mit Salat und Brot','Frisch gegrillt',900,2),
        (r,c,'13','7 Cevapcici mit Kajmak und Brot','Frisch gegrillt, mit Kajmak',900,3),
        (r,c,'14','10 Cevapcici mit Salat und Brot','Frisch gegrillt',1200,4),
        (r,c,'15','10 Cevapcici mit Kajmak und Brot','Frisch gegrillt, mit Kajmak',1300,5),
        (r,c,'16','Balkan Mix-Grillplatte','Für 1 Person: 5 Cevapcici, Hackfleischfrikadelle, Hähnchenfilet, Sucuk, Pommes, Salat',1600,6),
        (r,c,'17','Balkan Mix-Grillplatte für 2 Personen','Hähnchen, Cevapcici, Sucuk, Frikadellen, Pommes, Salat',3100,7),
        (r,c,'18','Balkan Mix-Grillplatte für 3 Personen','Hähnchen, Cevapcici, Sucuk, Frikadellen, Pommes, Salat',4500,8),
        (r,c,'19','Pleskavica','Gegrillter Hackfleischlaib nach Balkan-Art',900,9),
        (r,c,'20','Pleskavica Šarri (mit Käse)','Mit Käsefüllung',1100,10),
        (r,c,'21','Pleskavica mit Kajmak','Mit Kajmak',1100,11),
        (r,c,'22','Hähnchenfilet mit Pilzsauce','Mit Mushroomsauce',1000,12);
    elsif cat = 'Burger' then
      insert into public.menu_items (restaurant_id, category_id, number, name, description, price_cents, sort) values
        (r,c,'30','Hamburger','Gegrilltes Fleischpatty',600,0),
        (r,c,'31','Hamburger mit Spiegelei','Mit Spiegelei, Salat und Sauce',700,1),
        (r,c,'32','Chicken Burger','Hähnchenpatty',600,2),
        (r,c,'33','Cheeseburger','Mit Käsescheibe',700,3),
        (r,c,'34','Tortilla','Hähnchen, Eisbergsalat, Kashkaval, Ketchup und Mayonnaise',600,4),
        (r,c,'35','Hot-Dog mit Käse','Würstchen im Brötchen mit Käse',300,5);
    elsif cat = 'Pizza' then
      insert into public.menu_items (restaurant_id, category_id, number, name, description, price_cents, sort) values
        (r,c,'40','Pizza Margherita','Tomatensauce und Käse · vegetarisch',800,0),
        (r,c,'41','Pizza Salami & Champignons (33 cm)','Salami, Champignons, Tomatensauce, Käse',1100,1),
        (r,c,'42','Pizza Thunfisch','Thunfisch, Tomatensauce, Käse',1100,2);
    elsif cat = 'Desserts & Süßspeisen' then
      insert into public.menu_items (restaurant_id, category_id, number, name, description, price_cents, sort) values
        (r,c,'50','Trileçe','Balkanischer Milchkuchen mit Karamell',500,0),
        (r,c,'51','Cheesecake Pistazie','Mit Pistaziencreme',600,1),
        (r,c,'52','Cheesecake Lotus','Mit Lotus-Karamellcreme',600,2),
        (r,c,'53','Cheesecake Nutella','Mit Nutella-Schokoladencreme',600,3);
    elsif cat = 'Snacks & Brot' then
      insert into public.menu_items (restaurant_id, category_id, number, name, description, price_cents, sort) values
        (r,c,'60','Croissant / Hörnchen mit Schokolade','Mit Schokoladenfüllung',250,0) returning id into it;
      insert into public.modifier_groups (restaurant_id, name, internal_name, kind, min_select, max_select, sort)
        values (r,'Sorte','croissant','single',1,1,10) returning id into g;
      insert into public.modifier_options (restaurant_id, group_id, name, price_cents, is_default, sort)
        values (r,g,'Croissant',0,true,0),(r,g,'Hörnchen',0,false,1);
      insert into public.item_modifier_groups (item_id, group_id, restaurant_id, sort) values (it,g,r,0);
      insert into public.menu_items (restaurant_id, category_id, number, name, description, price_cents, sort) values
        (r,c,'61','Hörnchen mit Würstchen und Sesam',null,300,1);
      insert into public.menu_items (restaurant_id, category_id, number, name, description, price_cents, sort) values
        (r,c,'62','Strudel','Mit Mohn oder Nüssen',250,2) returning id into it;
      insert into public.modifier_groups (restaurant_id, name, internal_name, kind, min_select, max_select, sort)
        values (r,'Füllung','strudel','single',1,1,11) returning id into g;
      insert into public.modifier_options (restaurant_id, group_id, name, price_cents, is_default, sort)
        values (r,g,'Mohn',0,true,0),(r,g,'Nüsse',0,false,1);
      insert into public.item_modifier_groups (item_id, group_id, restaurant_id, sort) values (it,g,r,0);
      insert into public.menu_items (restaurant_id, category_id, number, name, description, price_cents, sort) values
        (r,c,'63','Blumenbrot (Bauernbrot)','Sauerteig, in Blumenform gebacken',200,3),
        (r,c,'64','Fladenbrot',null,200,4),
        (r,c,'65','Hausbrot',null,200,5);
    end if;
    -- "Kalte Getränke" bleibt vorerst leer (Ayran-Preis fehlt noch).
  end loop;
end $$;

select c.name, count(i.id) as items
from public.menu_categories c
left join public.menu_items i on i.category_id = c.id
where c.restaurant_id = (select id from public.restaurants where slug = 'liana-backerei')
group by c.name, c.sort order by c.sort;

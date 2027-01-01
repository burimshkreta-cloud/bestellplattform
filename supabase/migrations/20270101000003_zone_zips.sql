-- Postcodes for the existing delivery zones (Bodrum, Liana) so the shop can find the zone from the PLZ.
update public.delivery_zones z set zip_codes = array['53894']
from public.restaurants r where r.id = z.restaurant_id and r.slug in ('bodrum','liana-backerei') and cardinality(z.zip_codes) = 0
  and z.name in ('Kommern','Kommern-Süd','Mechernich','Schaven','Gehn','Denrath','Roggendorf','Eicks','Katzvey','Schützendorf','Berg','Breitenbenden','Firmenich','Obergartzem','Glehn','Floisdorf','Hostel','Strempt','Wallenthal','Vussem','Wachendorf','Antweiler','Lessenich','Bergbuir','Bleibuir','Kalenberg','Satzvey','Scheven','Lückerath');
update public.delivery_zones z set zip_codes = array['53909']
from public.restaurants r where r.id = z.restaurant_id and r.slug = 'bodrum' and cardinality(z.zip_codes) = 0
  and z.name in ('Schwerfen','Enzen','Sinzenich','Virnich','Lövenich','Linzenich','Bürvenich','Ülpenich');
update public.delivery_zones z set zip_codes = array['53881']
from public.restaurants r where r.id = z.restaurant_id and r.slug = 'bodrum' and cardinality(z.zip_codes) = 0
  and z.name in ('Wisskirchen','Euenheim');

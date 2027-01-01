-- Shop footer: tagline, links, social profiles, restaurant (not online) opening hours.
alter table public.restaurants
  add column tagline text check (char_length(tagline) <= 160),
  add column website_url text,
  add column instagram_url text,
  add column facebook_url text,
  add column tiktok_url text,
  add column google_maps_url text,
  add column house_hours jsonb not null default '[]'::jsonb check (jsonb_typeof(house_hours) = 'array');
comment on column public.restaurants.house_hours is 'Restaurant opening hours shown in the shop footer: [{"days":"Montag – Donnerstag","time":"10:00 – 22:00"}]';

-- Public bucket for logos and dish photos. Files live under {restaurant_id}/…
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('public-assets', 'public-assets', true, 2097152, array['image/png','image/jpeg','image/webp','image/svg+xml'])
on conflict (id) do nothing;

create policy "managers upload assets" on storage.objects for insert to authenticated
  with check (bucket_id = 'public-assets' and public.has_role(((storage.foldername(name))[1])::uuid, '{owner,manager}'));
create policy "managers update assets" on storage.objects for update to authenticated
  using (bucket_id = 'public-assets' and public.has_role(((storage.foldername(name))[1])::uuid, '{owner,manager}'));
create policy "managers delete assets" on storage.objects for delete to authenticated
  using (bucket_id = 'public-assets' and public.has_role(((storage.foldername(name))[1])::uuid, '{owner,manager}'));

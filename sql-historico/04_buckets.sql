-- ============================================================
-- BUCKETS DE STORAGE (imagenes y videos)
-- Pegar TAL CUAL y pulsar Run. Son 12 lineas.
-- ============================================================

insert into storage.buckets (id, name, public)
values ('images', 'images', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('videos', 'videos', true)
on conflict (id) do nothing;

drop policy if exists "public_read_images" on storage.objects;
create policy "public_read_images" on storage.objects
  for select using (bucket_id = 'images');

drop policy if exists "public_read_videos" on storage.objects;
create policy "public_read_videos" on storage.objects
  for select using (bucket_id = 'videos');

drop policy if exists "admin_all_images" on storage.objects;
create policy "admin_all_images" on storage.objects
  for all to authenticated
  using (bucket_id = 'images' and public.is_admin())
  with check (bucket_id = 'images' and public.is_admin());

drop policy if exists "admin_all_videos" on storage.objects;
create policy "admin_all_videos" on storage.objects
  for all to authenticated
  using (bucket_id = 'videos' and public.is_admin())
  with check (bucket_id = 'videos' and public.is_admin());

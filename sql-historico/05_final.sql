-- ============================================================
-- ULTIMO PASO: buckets + tu cuenta como administradora
-- Pegar TAL CUAL y pulsar Run.
-- ============================================================

-- 1) Tu cuenta queda como administradora
insert into public.admin_users (user_id)
values ('95f2946a-78dc-464e-9986-564a1e5af258')
on conflict (user_id) do nothing;

-- 2) Buckets de imagenes y videos
insert into storage.buckets (id, name, public)
values ('images', 'images', true) on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('videos', 'videos', true) on conflict (id) do nothing;

-- 3) Permisos de lectura publica en esos buckets
drop policy if exists "public_read_images" on storage.objects;
create policy "public_read_images" on storage.objects
  for select using (bucket_id = 'images');

drop policy if exists "public_read_videos" on storage.objects;
create policy "public_read_videos" on storage.objects
  for select using (bucket_id = 'videos');

-- 4) Solo el administrador puede subir o borrar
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

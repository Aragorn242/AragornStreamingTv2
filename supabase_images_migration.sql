-- AragornStreamingTV - migración para imágenes de portadas
-- Ejecutar en Supabase > SQL Editor después de supabase_setup.sql.

insert into storage.buckets (id, name, public)
values ('images','images',true)
on conflict (id) do nothing;

-- Evita conflictos si esta migración se ejecuta más de una vez.
drop policy if exists "public read content images" on storage.objects;
drop policy if exists "admins upload content images" on storage.objects;
drop policy if exists "admins update content images" on storage.objects;
drop policy if exists "admins delete content images" on storage.objects;

create policy "public read content images"
on storage.objects for select
using (bucket_id = 'images');

create policy "admins upload content images"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'images'
  and exists (select 1 from public.admin_users a where a.user_id = auth.uid())
);

create policy "admins update content images"
on storage.objects for update to authenticated
using (
  bucket_id = 'images'
  and exists (select 1 from public.admin_users a where a.user_id = auth.uid())
)
with check (
  bucket_id = 'images'
  and exists (select 1 from public.admin_users a where a.user_id = auth.uid())
);

create policy "admins delete content images"
on storage.objects for delete to authenticated
using (
  bucket_id = 'images'
  and exists (select 1 from public.admin_users a where a.user_id = auth.uid())
);

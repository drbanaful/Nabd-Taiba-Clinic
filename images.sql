-- Nabd Taiba Medical Clinic: image uploads from the HIMS panel.
-- Run once in Supabase > SQL Editor, after schema.sql. Safe to run twice.

-- 1. Public storage bucket for clinic photos
insert into storage.buckets (id, name, public)
values ('clinic-images', 'clinic-images', true)
on conflict (id) do update set public = true;

-- 2. Which photo belongs to which place on the website
create table if not exists site_images (
  key text primary key,
  url text not null,
  path text,
  updated_at timestamptz default now()
);

alter table site_images enable row level security;

drop policy if exists "public read site images" on site_images;
create policy "public read site images" on site_images for select using (true);

drop policy if exists "editors write site images" on site_images;
create policy "editors write site images" on site_images for all
  using (staff_role() in ('super_admin', 'content_editor'))
  with check (staff_role() in ('super_admin', 'content_editor'));

grant select on site_images to anon, authenticated;
grant insert, update, delete on site_images to authenticated;

-- 3. Who may upload, replace and delete files in the bucket
drop policy if exists "clinic images public read" on storage.objects;
create policy "clinic images public read" on storage.objects
  for select using (bucket_id = 'clinic-images');

drop policy if exists "clinic images staff upload" on storage.objects;
create policy "clinic images staff upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'clinic-images' and public.staff_role() in ('super_admin', 'content_editor'));

drop policy if exists "clinic images staff update" on storage.objects;
create policy "clinic images staff update" on storage.objects
  for update to authenticated
  using (bucket_id = 'clinic-images' and public.staff_role() in ('super_admin', 'content_editor'));

drop policy if exists "clinic images staff delete" on storage.objects;
create policy "clinic images staff delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'clinic-images' and public.staff_role() in ('super_admin', 'content_editor'));

-- 4. Small text cleanup: the sample doctor bios mentioned the old panel name
update doctors set bio_en = replace(bio_en, 'via the CMS', 'via HIMS') where bio_en like '%via the CMS%';
update doctors set bio_en = replace(bio_en, 'via Nabd Taiba CMS', 'via Nabd Taiba HIMS') where bio_en like '%via Nabd Taiba CMS%';

-- VIGAS Personal website — Supabase setup
-- Run once in Supabase → SQL Editor (project region: Frankfurt / eu-central-1).

-- 1. Site content: one row ("main") holding all texts in all languages + company settings.
create table if not exists public.site_content (
  id          text primary key default 'main',
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  updated_by  text
);

-- 2. Who may edit: add a row here for every admin user (Authentication → Users → copy the UUID).
create table if not exists public.admins (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now()
);

alter table public.site_content enable row level security;
alter table public.admins enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- Anyone may read the published texts (the website does this).
drop policy if exists "content readable by everyone" on public.site_content;
create policy "content readable by everyone" on public.site_content
  for select using (true);

-- Only admins may create or change them.
drop policy if exists "content insert by admins" on public.site_content;
create policy "content insert by admins" on public.site_content
  for insert with check (public.is_admin());
drop policy if exists "content update by admins" on public.site_content;
create policy "content update by admins" on public.site_content
  for update using (public.is_admin()) with check (public.is_admin());

-- An admin can see their own admin row (used by the panel and /api/revalidate).
drop policy if exists "admins see themselves" on public.admins;
create policy "admins see themselves" on public.admins
  for select using (user_id = auth.uid());

-- 3. Images uploaded from the panel (public bucket, only admins can write).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-images', 'site-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "site images readable" on storage.objects;
create policy "site images readable" on storage.objects
  for select using (bucket_id = 'site-images');
drop policy if exists "site images upload by admins" on storage.objects;
create policy "site images upload by admins" on storage.objects
  for insert with check (bucket_id = 'site-images' and public.is_admin());
drop policy if exists "site images update by admins" on storage.objects;
create policy "site images update by admins" on storage.objects
  for update using (bucket_id = 'site-images' and public.is_admin());
drop policy if exists "site images delete by admins" on storage.objects;
create policy "site images delete by admins" on storage.objects
  for delete using (bucket_id = 'site-images' and public.is_admin());

-- 4. After creating the admin user in Authentication → Users, register them:
-- insert into public.admins (user_id) values ('PASTE-USER-UUID-HERE');

-- PhotoVault database schema & Row Level Security (RLS) policies
-- Run this in the Supabase SQL Editor, and create a PRIVATE Storage bucket named "photos".

-- 1. Metadata table for uploaded photos
create table public.photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  file_path text not null,          -- path inside the "photos" storage bucket
  file_name text not null,          -- original file name
  size_bytes integer not null,
  created_at timestamptz not null default now()
);

-- Grant least-privilege table access to logged-in users only (RLS enforces row ownership below)
grant usage on schema public to authenticated;
grant select, insert, delete on table public.photos to authenticated;

-- Enable RLS so Postgres denies all access unless a policy explicitly allows it
alter table public.photos enable row level security;

create policy "own photos: select" on public.photos
  for select using (auth.uid() = user_id);

create policy "own photos: insert" on public.photos
  for insert with check (auth.uid() = user_id);

create policy "own photos: delete" on public.photos
  for delete using (auth.uid() = user_id);

-- 2. Storage policies for the private "photos" bucket
-- Object paths follow: {user_id}/{uuid}-{sanitized_file_name}
create policy "own folder: select" on storage.objects
  for select using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "own folder: insert" on storage.objects
  for insert with check (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "own folder: delete" on storage.objects
  for delete using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
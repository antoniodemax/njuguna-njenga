-- Projects shown on the portfolio, the list of people allowed to change them,
-- and the storage bucket for their screenshots.
-- Run once in the Supabase SQL editor (or with `supabase db push`). Safe to run again.

-- Who may change projects. Add the owner's user id here after creating his account:
--   insert into public.owners (user_id) values ('<id from Authentication > Users>');
create table if not exists public.owners (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- No policies on purpose: nobody reads or edits this list through the API, only from the dashboard.
alter table public.owners enable row level security;

-- True when the signed-in user is an owner. Runs with the definer's rights so the
-- policies below can check the list without the list itself being readable.
create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.owners where user_id = (select auth.uid()));
$$;

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  category text not null check (length(trim(category)) > 0),
  -- Says honestly how finished the thing is: "Live demo", "Hackathon prototype".
  status text not null check (length(trim(status)) > 0),
  line text not null check (length(trim(line)) > 0),
  image_url text not null check (length(trim(image_url)) > 0),
  live_url text not null check (live_url like 'https://%'),
  repo_url text check (repo_url is null or repo_url like 'https://%'),
  -- Shown on the home page. Every project is on the "All projects" page.
  featured boolean not null default false,
  -- Lower comes first.
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_position_idx on public.projects (position);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists projects_touch_updated_at on public.projects;
create trigger projects_touch_updated_at
  before update on public.projects
  for each row execute function public.touch_updated_at();

alter table public.projects enable row level security;

grant select on public.projects to anon, authenticated;
grant insert, update, delete on public.projects to authenticated;

drop policy if exists "Anyone can read projects" on public.projects;
create policy "Anyone can read projects"
  on public.projects for select
  to anon, authenticated
  using (true);

drop policy if exists "Owners can add projects" on public.projects;
create policy "Owners can add projects"
  on public.projects for insert
  to authenticated
  with check (public.is_owner());

drop policy if exists "Owners can change projects" on public.projects;
create policy "Owners can change projects"
  on public.projects for update
  to authenticated
  using (public.is_owner())
  with check (public.is_owner());

drop policy if exists "Owners can delete projects" on public.projects;
create policy "Owners can delete projects"
  on public.projects for delete
  to authenticated
  using (public.is_owner());

-- Screenshots. The bucket is public, so anyone can view an image by its address;
-- only owners can upload, replace or delete.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('project-images', 'project-images', true, 2097152, array['image/webp', 'image/png', 'image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Owners can upload project images" on storage.objects;
create policy "Owners can upload project images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'project-images' and public.is_owner());

drop policy if exists "Owners can replace project images" on storage.objects;
create policy "Owners can replace project images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'project-images' and public.is_owner())
  with check (bucket_id = 'project-images' and public.is_owner());

drop policy if exists "Owners can delete project images" on storage.objects;
create policy "Owners can delete project images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'project-images' and public.is_owner());

-- Deleting through the API first looks the file up, so owners also need to see their bucket's rows.
drop policy if exists "Owners can list project images" on storage.objects;
create policy "Owners can list project images"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'project-images' and public.is_owner());

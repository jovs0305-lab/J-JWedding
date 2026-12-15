create table if not exists public.rsvps (
  id bigint generated always as identity primary key,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 80),
  attending boolean not null,
  guest_count integer not null,
  created_at timestamptz not null default now(),
  constraint rsvps_guest_count_valid check (
    (attending and guest_count >= 1)
    or (not attending and guest_count = 0)
  )
);

create table if not exists public.wedding_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.rsvps enable row level security;
alter table public.wedding_admins enable row level security;

revoke all on table public.rsvps from public, anon, authenticated;
grant insert (full_name, attending, guest_count) on table public.rsvps to anon;
grant select on table public.rsvps to authenticated;

revoke all on table public.wedding_admins from public, anon, authenticated;
grant select on table public.wedding_admins to authenticated;

drop policy if exists "Guests can submit RSVPs" on public.rsvps;
create policy "Guests can submit RSVPs"
  on public.rsvps for insert to anon
  with check (true);

drop policy if exists "Admins can view RSVPs" on public.rsvps;
create policy "Admins can view RSVPs"
  on public.rsvps for select to authenticated
  using (
    exists (
      select 1 from public.wedding_admins
      where wedding_admins.user_id = auth.uid()
    )
  );

drop policy if exists "Admins can identify themselves" on public.wedding_admins;
create policy "Admins can identify themselves"
  on public.wedding_admins for select to authenticated
  using (user_id = auth.uid());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'prenup-photos',
  'prenup-photos',
  true,
  52428800,
  array['image/jpeg', 'image/png', 'image/webp', 'video/mp4']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view prenup photos" on storage.objects;
create policy "Public can view prenup photos"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'prenup-photos');

drop policy if exists "Wedding admins can upload prenup photos" on storage.objects;
create policy "Wedding admins can upload prenup photos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'prenup-photos'
    and exists (
      select 1 from public.wedding_admins
      where wedding_admins.user_id = auth.uid()
    )
  );

drop policy if exists "Wedding admins can delete prenup photos" on storage.objects;
create policy "Wedding admins can delete prenup photos"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'prenup-photos'
    and exists (
      select 1 from public.wedding_admins
      where wedding_admins.user_id = auth.uid()
    )
  );

-- Christmas Wonderland — Phase 4 Schema & Security Policies (Supabase / PostgreSQL)
-- Scope: Player Profile + Online Presence + Community Memory Board (1 photo per player).
-- Christmas Tree Decoration & Snowman remain personal/local per player.
-- Safe to re-run (idempotent).

-- 1. Players table (Profile + Online Presence)
create table if not exists public.players (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 16),
  bio text not null default 'Merry Christmas!' check (char_length(bio) <= 40),
  look jsonb not null,
  joined_date date not null default current_date,
  featured_photo_url text,
  is_online boolean not null default true,
  last_seen_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_players_online_seen
  on public.players (last_seen_at desc)
  where is_online = true;

-- 2. Community Memory Board (strictly 1 photo per player via user_id PK)
create table if not exists public.memory_board_posts (
  user_id uuid primary key references public.players(user_id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 16),
  photo_path text not null,
  photo_url text not null,
  width smallint not null check (width between 64 and 1600),
  height smallint not null check (height between 64 and 1600),
  taken_date date not null default current_date,
  caption text not null default '' check (char_length(caption) <= 40),
  updated_at timestamptz not null default now()
);

create index if not exists idx_board_updated
  on public.memory_board_posts (updated_at desc);

-- 3. Row Level Security (RLS) & Privileges
grant usage on schema public to anon, authenticated;
grant select on public.players, public.memory_board_posts to anon, authenticated;
grant insert, update, delete on public.players, public.memory_board_posts to authenticated;

alter table public.players enable row level security;
alter table public.memory_board_posts enable row level security;

drop policy if exists "players_public_read" on public.players;
create policy "players_public_read"
  on public.players for select
  to anon, authenticated
  using (true);

drop policy if exists "players_owner_insert" on public.players;
create policy "players_owner_insert"
  on public.players for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "players_owner_update" on public.players;
create policy "players_owner_update"
  on public.players for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "players_owner_delete" on public.players;
create policy "players_owner_delete"
  on public.players for delete
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "board_public_read" on public.memory_board_posts;
create policy "board_public_read"
  on public.memory_board_posts for select
  to anon, authenticated
  using (true);

drop policy if exists "board_owner_insert" on public.memory_board_posts;
create policy "board_owner_insert"
  on public.memory_board_posts for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "board_owner_update" on public.memory_board_posts;
create policy "board_owner_update"
  on public.memory_board_posts for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "board_owner_delete" on public.memory_board_posts;
create policy "board_owner_delete"
  on public.memory_board_posts for delete
  to authenticated
  using (auth.uid() = user_id);

-- 4. Storage Bucket for Community Memory Board photos (max 150 KB JPEG)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('board-photos', 'board-photos', true, 153600, array['image/jpeg'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "board_photos_public_read" on storage.objects;
create policy "board_photos_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'board-photos');

drop policy if exists "board_photos_owner_insert" on storage.objects;
create policy "board_photos_owner_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'board-photos'
    and name = (auth.uid()::text || '/board.jpg')
  );

drop policy if exists "board_photos_owner_update" on storage.objects;
create policy "board_photos_owner_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'board-photos'
    and name = (auth.uid()::text || '/board.jpg')
  )
  with check (
    bucket_id = 'board-photos'
    and name = (auth.uid()::text || '/board.jpg')
  );

drop policy if exists "board_photos_owner_delete" on storage.objects;
create policy "board_photos_owner_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'board-photos'
    and name = (auth.uid()::text || '/board.jpg')
  );

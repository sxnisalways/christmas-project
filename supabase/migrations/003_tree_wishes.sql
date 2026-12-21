-- Christmas Wonderland — Shared Wish Tree (1 wish per player, editable/deletable).
-- Safe to re-run (idempotent). Follows the RLS pattern of 001_phase4_schema.sql.

create table if not exists public.tree_wishes (
  user_id uuid primary key references public.players(user_id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 16),
  ornament text not null default 'star' check (ornament in ('star', 'bell', 'gift', 'flake', 'bauble', 'heart')),
  recipient text not null default '' check (char_length(recipient) <= 24),
  message text not null check (char_length(message) between 1 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tree_wishes_updated
  on public.tree_wishes (updated_at desc);

grant select on public.tree_wishes to anon, authenticated;
grant insert, update, delete on public.tree_wishes to authenticated;

alter table public.tree_wishes enable row level security;

drop policy if exists "tree_wishes_public_read" on public.tree_wishes;
create policy "tree_wishes_public_read"
  on public.tree_wishes for select
  to anon, authenticated
  using (true);

drop policy if exists "tree_wishes_owner_insert" on public.tree_wishes;
create policy "tree_wishes_owner_insert"
  on public.tree_wishes for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "tree_wishes_owner_update" on public.tree_wishes;
create policy "tree_wishes_owner_update"
  on public.tree_wishes for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "tree_wishes_owner_delete" on public.tree_wishes;
create policy "tree_wishes_owner_delete"
  on public.tree_wishes for delete
  to authenticated
  using (auth.uid() = user_id);

notify pgrst, 'reload schema';

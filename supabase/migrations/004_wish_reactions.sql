-- Christmas Wonderland — Wish Tree Emoji Reactions (1 toggle per user/wish/emoji).
-- Safe to re-run (idempotent).

create table if not exists public.tree_wish_reactions (
  wish_user_id uuid not null references public.tree_wishes(user_id) on delete cascade,
  reactor_user_id uuid not null references public.players(user_id) on delete cascade,
  emoji text not null check (emoji in ('heart', 'tree', 'sparkle')),
  created_at timestamptz not null default now(),
  primary key (wish_user_id, reactor_user_id, emoji)
);

create index if not exists idx_tree_wish_reactions_wish
  on public.tree_wish_reactions (wish_user_id);

grant select on public.tree_wish_reactions to anon, authenticated;
grant insert, delete on public.tree_wish_reactions to authenticated;

alter table public.tree_wish_reactions enable row level security;

drop policy if exists "tree_wish_reactions_public_read" on public.tree_wish_reactions;
create policy "tree_wish_reactions_public_read"
  on public.tree_wish_reactions for select
  to anon, authenticated
  using (true);

drop policy if exists "tree_wish_reactions_owner_insert" on public.tree_wish_reactions;
create policy "tree_wish_reactions_owner_insert"
  on public.tree_wish_reactions for insert
  to authenticated
  with check (auth.uid() = reactor_user_id);

drop policy if exists "tree_wish_reactions_owner_delete" on public.tree_wish_reactions;
create policy "tree_wish_reactions_owner_delete"
  on public.tree_wish_reactions for delete
  to authenticated
  using (auth.uid() = reactor_user_id);

notify pgrst, 'reload schema';

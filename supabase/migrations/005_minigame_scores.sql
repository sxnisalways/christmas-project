-- Christmas Wonderland — Ice Rink Gift Catch Minigame Leaderboard (1 best score per player).
-- Safe to re-run (idempotent). Follows the RLS pattern of 003_tree_wishes.sql.

create table if not exists public.minigame_scores (
  player_id uuid primary key,
  player_name text not null check (char_length(player_name) between 1 and 16),
  best_score integer not null default 0 check (best_score >= 0 and best_score <= 99999),
  updated_at timestamptz not null default now()
);

create index if not exists idx_minigame_scores_best
  on public.minigame_scores (best_score desc, updated_at asc);

grant select on public.minigame_scores to anon, authenticated;
grant insert, update on public.minigame_scores to authenticated;

alter table public.minigame_scores enable row level security;

drop policy if exists "minigame_scores_public_read" on public.minigame_scores;
create policy "minigame_scores_public_read"
  on public.minigame_scores for select
  to anon, authenticated
  using (true);

drop policy if exists "minigame_scores_owner_insert" on public.minigame_scores;
create policy "minigame_scores_owner_insert"
  on public.minigame_scores for insert
  to authenticated
  with check (auth.uid() = player_id);

drop policy if exists "minigame_scores_owner_update" on public.minigame_scores;
create policy "minigame_scores_owner_update"
  on public.minigame_scores for update
  to authenticated
  using (auth.uid() = player_id)
  with check (auth.uid() = player_id);

notify pgrst, 'reload schema';

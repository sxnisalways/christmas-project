-- Christmas Wonderland — Bakery Rush 20s Minigame Leaderboard (1 best score per player).
-- Safe to re-run (idempotent). Follows the RLS pattern of 005_minigame_scores.sql.

create table if not exists public.bakery_scores (
  player_id uuid primary key,
  player_name text not null check (char_length(player_name) between 1 and 16),
  best_score integer not null default 0 check (best_score >= 0 and best_score <= 99999),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bakery_scores_best
  on public.bakery_scores (best_score desc, updated_at asc);

grant select on public.bakery_scores to anon, authenticated;
grant insert, update on public.bakery_scores to authenticated;

alter table public.bakery_scores enable row level security;

drop policy if exists "bakery_scores_public_read" on public.bakery_scores;
create policy "bakery_scores_public_read"
  on public.bakery_scores for select
  to anon, authenticated
  using (true);

drop policy if exists "bakery_scores_owner_insert" on public.bakery_scores;
create policy "bakery_scores_owner_insert"
  on public.bakery_scores for insert
  to authenticated
  with check (auth.uid() = player_id);

drop policy if exists "bakery_scores_owner_update" on public.bakery_scores;
create policy "bakery_scores_owner_update"
  on public.bakery_scores for update
  to authenticated
  using (auth.uid() = player_id)
  with check (auth.uid() = player_id);

notify pgrst, 'reload schema';

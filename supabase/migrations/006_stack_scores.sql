-- Christmas Wonderland — Gift Tower Stack Minigame Leaderboard (1 best floors per player).
-- Safe to re-run (idempotent). Follows the RLS pattern of 005_minigame_scores.sql.

create table if not exists public.stack_scores (
  player_id uuid primary key,
  player_name text not null check (char_length(player_name) between 1 and 16),
  best_floors integer not null default 0 check (best_floors >= 0 and best_floors <= 999),
  updated_at timestamptz not null default now()
);

create index if not exists idx_stack_scores_best
  on public.stack_scores (best_floors desc, updated_at asc);

grant select on public.stack_scores to anon, authenticated;
grant insert, update on public.stack_scores to authenticated;

alter table public.stack_scores enable row level security;

drop policy if exists "stack_scores_public_read" on public.stack_scores;
create policy "stack_scores_public_read"
  on public.stack_scores for select
  to anon, authenticated
  using (true);

drop policy if exists "stack_scores_owner_insert" on public.stack_scores;
create policy "stack_scores_owner_insert"
  on public.stack_scores for insert
  to authenticated
  with check (auth.uid() = player_id);

drop policy if exists "stack_scores_owner_update" on public.stack_scores;
create policy "stack_scores_owner_update"
  on public.stack_scores for update
  to authenticated
  using (auth.uid() = player_id)
  with check (auth.uid() = player_id);

notify pgrst, 'reload schema';

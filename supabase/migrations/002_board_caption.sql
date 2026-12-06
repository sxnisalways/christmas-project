-- Christmas Wonderland — Add optional short caption (max 40 chars) to Memory Board posts.
-- Safe to re-run (idempotent).
alter table public.memory_board_posts
  add column if not exists caption text not null default '';

alter table public.memory_board_posts
  drop constraint if exists memory_board_posts_caption_len;

alter table public.memory_board_posts
  add constraint memory_board_posts_caption_len check (char_length(caption) <= 40);

notify pgrst, 'reload schema';

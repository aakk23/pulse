-- Pulse MVP — 0003_fk_indexes.sql
-- Covering indexes for foreign keys flagged by Supabase performance advisor.

create index if not exists idx_bookmarks_post_id
  on public.bookmarks (post_id);

create index if not exists idx_posts_quote_of_id
  on public.posts (quote_of_id)
  where quote_of_id is not null;

create index if not exists idx_posts_repost_of_id
  on public.posts (repost_of_id)
  where repost_of_id is not null;

create index if not exists idx_user_topic_affinities_hashtag_id
  on public.user_topic_affinities (hashtag_id);

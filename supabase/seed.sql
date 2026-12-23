-- Pulse MVP — Optional development seed data
-- Run after creating demo auth users or via `supabase db reset` locally.
-- This script creates 5 sample hashtags and initial trending snapshots so
-- /trending renders meaningful data right away during development.

insert into public.hashtags (tag, posts_count)
values
  ('buildinpublic', 12),
  ('postgres', 9),
  ('typescript', 8),
  ('indiehacker', 6),
  ('nextjs', 5)
on conflict (tag) do nothing;

insert into public.trending_snapshots (kind, entity_key, score, velocity_1h, post_count_24h, rank)
values
  ('hashtag', 'buildinpublic', 4.8, 12.0, 12, 1),
  ('hashtag', 'postgres', 3.9, 9.0, 9, 2),
  ('hashtag', 'typescript', 3.5, 8.0, 8, 3),
  ('hashtag', 'indiehacker', 2.8, 6.0, 6, 4),
  ('hashtag', 'nextjs', 2.4, 5.0, 5, 5);

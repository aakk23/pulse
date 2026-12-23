-- Pulse MVP — 0001_initial_schema.sql
-- Text-only microblogging platform schema with future-ready post_media hook.
-- Designed for Supabase Free Tier (500 MB DB, 5 GB egress, PgBouncer pooling).

create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists citext with schema extensions;

-- ─── 1. Profiles (1:1 with auth.users) ────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  handle extensions.citext not null unique
    check (handle ~ '^[a-zA-Z0-9_]{3,24}$'),
  display_name text not null check (char_length(trim(display_name)) between 1 and 50),
  bio text not null default '' check (char_length(bio) <= 160),
  avatar_url text, -- Optional / reserved for Phase 2 Cloudflare R2 uploads
  followers_count integer not null default 0 check (followers_count >= 0),
  following_count integer not null default 0 check (following_count >= 0),
  posts_count integer not null default 0 check (posts_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_profiles_handle_trgm on public.profiles using gin (handle extensions.gin_trgm_ops);
create index idx_profiles_name_trgm on public.profiles using gin (display_name extensions.gin_trgm_ops);

-- ─── 2. Social Graph ──────────────────────────────────────────────────────────
create table public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create index idx_follows_following on public.follows (following_id, created_at desc);

-- ─── 3. Posts (Text, Replies, Reposts, Quote Posts) ───────────────────────────
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text check (body is null or char_length(trim(body)) between 1 and 280),
  reply_to_id uuid references public.posts(id) on delete set null,
  root_post_id uuid references public.posts(id) on delete set null,
  repost_of_id uuid references public.posts(id) on delete cascade,
  quote_of_id uuid references public.posts(id) on delete set null,
  lang text not null default 'en',
  likes_count integer not null default 0 check (likes_count >= 0),
  replies_count integer not null default 0 check (replies_count >= 0),
  reposts_count integer not null default 0 check (reposts_count >= 0),
  quotes_count integer not null default 0 check (quotes_count >= 0),
  bookmarks_count integer not null default 0 check (bookmarks_count >= 0),
  search_tsv tsvector generated always as (
    to_tsvector('english', coalesce(body, ''))
  ) stored,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  -- Pure reposts have NULL body; all other posts require non-empty body
  constraint chk_post_shape check (
    (repost_of_id is not null and body is null and reply_to_id is null and quote_of_id is null)
    or (repost_of_id is null and body is not null)
  )
);

create unique index idx_posts_unique_repost
  on public.posts (author_id, repost_of_id)
  where repost_of_id is not null and deleted_at is null;

create index idx_posts_feed_recent
  on public.posts (created_at desc, id desc)
  where deleted_at is null;

create index idx_posts_author_recent
  on public.posts (author_id, created_at desc, id desc)
  where deleted_at is null;

create index idx_posts_reply_to
  on public.posts (reply_to_id, created_at asc)
  where reply_to_id is not null and deleted_at is null;

create index idx_posts_root_thread
  on public.posts (root_post_id, created_at asc)
  where root_post_id is not null and deleted_at is null;

create index idx_posts_search_tsv on public.posts using gin (search_tsv);

-- ─── 4. Future-Ready Media Hook (Phase 2: Images/Videos via Cloudflare R2) ─────
create table public.post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  media_type text not null check (media_type in ('image', 'video', 'gif')),
  storage_key text not null,
  mime_type text not null,
  width integer,
  height integer,
  duration_ms integer,
  blurhash text,
  alt_text text not null default '' check (char_length(alt_text) <= 420),
  position smallint not null default 0 check (position between 0 and 3),
  created_at timestamptz not null default now(),
  unique (post_id, position)
);

-- ─── 5. Hashtags ──────────────────────────────────────────────────────────────
create table public.hashtags (
  id bigint generated always as identity primary key,
  tag extensions.citext not null unique check (tag ~ '^[a-zA-Z0-9_]{1,64}$'),
  posts_count integer not null default 0 check (posts_count >= 0),
  created_at timestamptz not null default now()
);

create table public.post_hashtags (
  post_id uuid not null references public.posts(id) on delete cascade,
  hashtag_id bigint not null references public.hashtags(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, hashtag_id)
);

create index idx_post_hashtags_tag_recent
  on public.post_hashtags (hashtag_id, created_at desc);

-- ─── 6. Engagement Tables ─────────────────────────────────────────────────────
create table public.likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

create index idx_likes_post_recent on public.likes (post_id, created_at desc);

create table public.bookmarks (
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

create index idx_bookmarks_user_recent on public.bookmarks (user_id, created_at desc);

-- ─── 7. Personalization Affinity (compact alternative to raw event logs) ──────
create table public.user_topic_affinities (
  user_id uuid not null references public.profiles(id) on delete cascade,
  hashtag_id bigint not null references public.hashtags(id) on delete cascade,
  score real not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, hashtag_id)
);

create index idx_affinities_user_top
  on public.user_topic_affinities (user_id, score desc);

-- ─── 8. Trending Snapshots (Redis fallback + pruned > 48h) ───────────────────
create table public.trending_snapshots (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('hashtag', 'post')),
  entity_key text not null,
  score real not null,
  velocity_1h real not null default 0,
  post_count_24h integer not null default 0,
  rank smallint not null,
  computed_at timestamptz not null default now()
);

create index idx_trending_latest
  on public.trending_snapshots (kind, computed_at desc, rank asc);

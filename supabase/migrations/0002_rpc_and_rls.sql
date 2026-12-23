-- Pulse MVP — 0002_rpc_and_rls.sql
-- Hardened atomic RPC functions (prevent counter drift & race conditions),
-- profile trigger, explicit least-privilege grants, and RLS policies.

-- ─── Utility: updated_at trigger ──────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ─── Helper: bump user topic affinity (internal only — NOT public API) ────────
create or replace function public.bump_post_affinity(
  p_user_id uuid,
  p_post_id uuid,
  p_delta real
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if p_user_id is null or p_post_id is null or p_delta = 0 then
    return;
  end if;

  insert into public.user_topic_affinities (user_id, hashtag_id, score, updated_at)
  select p_user_id, ph.hashtag_id, greatest(0, p_delta), now()
  from public.post_hashtags ph
  where ph.post_id = p_post_id
  on conflict (user_id, hashtag_id) do update
    set score = greatest(
          0,
          public.user_topic_affinities.score *
            power(0.95, extract(epoch from (now() - public.user_topic_affinities.updated_at)) / 86400.0)
          + p_delta
        ),
        updated_at = now();
end;
$$;

revoke execute on function public.bump_post_affinity(uuid, uuid, real) from public, anon, authenticated;

-- ─── Auto-create profile placeholder on auth.users signup ─────────────────────
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_base text;
  v_handle text;
  v_display text;
begin
  v_base := coalesce(
    new.raw_user_meta_data ->> 'handle',
    regexp_replace(split_part(coalesce(new.email, 'user'), '@', 1), '[^a-zA-Z0-9_]', '_', 'g')
  );
  v_base := left(regexp_replace(v_base, '_+', '_', 'g'), 16);
  if char_length(v_base) < 3 then
    v_base := 'user_' || v_base;
  end if;

  v_handle := v_base;
  if exists (select 1 from public.profiles where handle = v_handle::extensions.citext) then
    v_handle := left(v_base, 17) || '_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);
  end if;

  v_display := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    v_handle
  );

  insert into public.profiles (id, handle, display_name)
  values (new.id, v_handle::extensions.citext, left(v_display, 50))
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─── RPC: create_post_atomic ──────────────────────────────────────────────────
create or replace function public.create_post_atomic(
  p_author_id uuid,
  p_body text,
  p_reply_to_id uuid default null,
  p_quote_of_id uuid default null,
  p_hashtags text[] default '{}'
)
returns public.posts
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_clean_body text;
  v_root_id uuid;
  v_post public.posts;
  v_tag text;
  v_tag_id bigint;
begin
  if (select auth.uid()) is distinct from p_author_id then
    raise exception 'forbidden: author mismatch';
  end if;

  v_clean_body := trim(coalesce(p_body, ''));
  if char_length(v_clean_body) < 1 or char_length(v_clean_body) > 280 then
    raise exception 'invalid_body: must be 1 to 280 characters';
  end if;

  if p_reply_to_id is not null then
    select coalesce(root_post_id, id) into v_root_id
    from public.posts
    where id = p_reply_to_id and deleted_at is null and repost_of_id is null;

    if not found then
      raise exception 'not_found: reply target does not exist';
    end if;
  end if;

  if p_quote_of_id is not null then
    perform 1 from public.posts
    where id = p_quote_of_id and deleted_at is null and repost_of_id is null;

    if not found then
      raise exception 'not_found: quote target does not exist';
    end if;
  end if;

  insert into public.posts (author_id, body, reply_to_id, root_post_id, quote_of_id)
  values (p_author_id, v_clean_body, p_reply_to_id, v_root_id, p_quote_of_id)
  returning * into v_post;

  update public.profiles
  set posts_count = posts_count + 1
  where id = p_author_id;

  if p_reply_to_id is not null then
    update public.posts set replies_count = replies_count + 1 where id = p_reply_to_id;
    perform public.bump_post_affinity(p_author_id, p_reply_to_id, 2.5);
  end if;

  if p_quote_of_id is not null then
    update public.posts set quotes_count = quotes_count + 1 where id = p_quote_of_id;
    perform public.bump_post_affinity(p_author_id, p_quote_of_id, 2.0);
  end if;

  if p_hashtags is not null then
    for v_tag in
      select distinct lower(trim(t))
      from unnest(p_hashtags) as t
      where trim(t) ~ '^[a-zA-Z0-9_]{1,64}$'
      limit 10
    loop
      insert into public.hashtags (tag, posts_count)
      values (v_tag::extensions.citext, 1)
      on conflict (tag) do update
        set posts_count = public.hashtags.posts_count + 1
      returning id into v_tag_id;

      insert into public.post_hashtags (post_id, hashtag_id)
      values (v_post.id, v_tag_id)
      on conflict do nothing;

      insert into public.user_topic_affinities (user_id, hashtag_id, score, updated_at)
      values (p_author_id, v_tag_id, 1.5, now())
      on conflict (user_id, hashtag_id) do update
        set score = public.user_topic_affinities.score + 1.5,
            updated_at = now();
    end loop;
  end if;

  return v_post;
end;
$$;

-- ─── RPC: toggle_like ─────────────────────────────────────────────────────────
create or replace function public.toggle_like(
  p_user_id uuid,
  p_post_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_deleted integer;
  v_count integer;
begin
  if (select auth.uid()) is distinct from p_user_id then
    raise exception 'forbidden: user mismatch';
  end if;

  delete from public.likes
  where user_id = p_user_id and post_id = p_post_id;
  get diagnostics v_deleted = row_count;

  if v_deleted > 0 then
    update public.posts
    set likes_count = greatest(0, likes_count - 1)
    where id = p_post_id
    returning likes_count into v_count;

    perform public.bump_post_affinity(p_user_id, p_post_id, -0.5);
    return jsonb_build_object('liked', false, 'likesCount', coalesce(v_count, 0));
  else
    perform 1 from public.posts where id = p_post_id and deleted_at is null and repost_of_id is null;
    if not found then
      raise exception 'not_found: post does not exist';
    end if;

    insert into public.likes (user_id, post_id) values (p_user_id, p_post_id);
    update public.posts
    set likes_count = likes_count + 1
    where id = p_post_id
    returning likes_count into v_count;

    perform public.bump_post_affinity(p_user_id, p_post_id, 1.0);
    return jsonb_build_object('liked', true, 'likesCount', coalesce(v_count, 0));
  end if;
end;
$$;

-- ─── RPC: toggle_bookmark ─────────────────────────────────────────────────────
create or replace function public.toggle_bookmark(
  p_user_id uuid,
  p_post_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_deleted integer;
  v_count integer;
begin
  if (select auth.uid()) is distinct from p_user_id then
    raise exception 'forbidden: user mismatch';
  end if;

  delete from public.bookmarks
  where user_id = p_user_id and post_id = p_post_id;
  get diagnostics v_deleted = row_count;

  if v_deleted > 0 then
    update public.posts
    set bookmarks_count = greatest(0, bookmarks_count - 1)
    where id = p_post_id
    returning bookmarks_count into v_count;

    return jsonb_build_object('bookmarked', false, 'bookmarksCount', coalesce(v_count, 0));
  else
    perform 1 from public.posts where id = p_post_id and deleted_at is null and repost_of_id is null;
    if not found then
      raise exception 'not_found: post does not exist';
    end if;

    insert into public.bookmarks (user_id, post_id) values (p_user_id, p_post_id);
    update public.posts
    set bookmarks_count = bookmarks_count + 1
    where id = p_post_id
    returning bookmarks_count into v_count;

    perform public.bump_post_affinity(p_user_id, p_post_id, 1.5);
    return jsonb_build_object('bookmarked', true, 'bookmarksCount', coalesce(v_count, 0));
  end if;
end;
$$;

-- ─── RPC: toggle_repost ───────────────────────────────────────────────────────
create or replace function public.toggle_repost(
  p_user_id uuid,
  p_target_post_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_existing_id uuid;
  v_count integer;
begin
  if (select auth.uid()) is distinct from p_user_id then
    raise exception 'forbidden: user mismatch';
  end if;

  select id into v_existing_id
  from public.posts
  where author_id = p_user_id
    and repost_of_id = p_target_post_id
    and deleted_at is null
  limit 1;

  if v_existing_id is not null then
    update public.posts set deleted_at = now() where id = v_existing_id;
    update public.posts
    set reposts_count = greatest(0, reposts_count - 1)
    where id = p_target_post_id
    returning reposts_count into v_count;

    update public.profiles
    set posts_count = greatest(0, posts_count - 1)
    where id = p_user_id;

    return jsonb_build_object('reposted', false, 'repostsCount', coalesce(v_count, 0));
  else
    perform 1 from public.posts where id = p_target_post_id and deleted_at is null and repost_of_id is null;
    if not found then
      raise exception 'not_found: post does not exist';
    end if;

    insert into public.posts (author_id, body, repost_of_id)
    values (p_user_id, null, p_target_post_id);

    update public.posts
    set reposts_count = reposts_count + 1
    where id = p_target_post_id
    returning reposts_count into v_count;

    update public.profiles
    set posts_count = posts_count + 1
    where id = p_user_id;

    perform public.bump_post_affinity(p_user_id, p_target_post_id, 2.0);
    return jsonb_build_object('reposted', true, 'repostsCount', coalesce(v_count, 0));
  end if;
end;
$$;

-- ─── RPC: toggle_follow ───────────────────────────────────────────────────────
create or replace function public.toggle_follow(
  p_follower_id uuid,
  p_following_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_deleted integer;
  v_followers_count integer;
begin
  if (select auth.uid()) is distinct from p_follower_id then
    raise exception 'forbidden: user mismatch';
  end if;

  if p_follower_id = p_following_id then
    raise exception 'invalid_follow: cannot follow yourself';
  end if;

  delete from public.follows
  where follower_id = p_follower_id and following_id = p_following_id;
  get diagnostics v_deleted = row_count;

  if v_deleted > 0 then
    update public.profiles
    set following_count = greatest(0, following_count - 1)
    where id = p_follower_id;

    update public.profiles
    set followers_count = greatest(0, followers_count - 1)
    where id = p_following_id
    returning followers_count into v_followers_count;

    return jsonb_build_object('following', false, 'followersCount', coalesce(v_followers_count, 0));
  else
    perform 1 from public.profiles where id = p_following_id;
    if not found then
      raise exception 'not_found: target profile does not exist';
    end if;

    insert into public.follows (follower_id, following_id)
    values (p_follower_id, p_following_id);

    update public.profiles
    set following_count = following_count + 1
    where id = p_follower_id;

    update public.profiles
    set followers_count = followers_count + 1
    where id = p_following_id
    returning followers_count into v_followers_count;

    return jsonb_build_object('following', true, 'followersCount', coalesce(v_followers_count, 0));
  end if;
end;
$$;

-- ─── RPC: soft_delete_post ────────────────────────────────────────────────────
create or replace function public.soft_delete_post(
  p_user_id uuid,
  p_post_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_post public.posts;
begin
  if (select auth.uid()) is distinct from p_user_id then
    raise exception 'forbidden: user mismatch';
  end if;

  select * into v_post
  from public.posts
  where id = p_post_id and deleted_at is null;

  if not found then
    return false;
  end if;

  if v_post.author_id <> p_user_id then
    raise exception 'forbidden: not post owner';
  end if;

  update public.posts set deleted_at = now() where id = p_post_id;

  update public.profiles
  set posts_count = greatest(0, posts_count - 1)
  where id = p_user_id;

  if v_post.reply_to_id is not null then
    update public.posts
    set replies_count = greatest(0, replies_count - 1)
    where id = v_post.reply_to_id;
  end if;

  if v_post.quote_of_id is not null then
    update public.posts
    set quotes_count = greatest(0, quotes_count - 1)
    where id = v_post.quote_of_id;
  end if;

  if v_post.repost_of_id is not null then
    update public.posts
    set reposts_count = greatest(0, reposts_count - 1)
    where id = v_post.repost_of_id;
  end if;

  update public.hashtags h
  set posts_count = greatest(0, h.posts_count - 1)
  from public.post_hashtags ph
  where ph.post_id = p_post_id and ph.hashtag_id = h.id;

  return true;
end;
$$;

-- ─── Row Level Security (RLS) ─────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.follows enable row level security;
alter table public.posts enable row level security;
alter table public.post_media enable row level security;
alter table public.hashtags enable row level security;
alter table public.post_hashtags enable row level security;
alter table public.likes enable row level security;
alter table public.bookmarks enable row level security;
alter table public.user_topic_affinities enable row level security;
alter table public.trending_snapshots enable row level security;

-- Public read tables
create policy "profiles_select_public" on public.profiles
  for select to anon, authenticated using (true);
create policy "profiles_update_owner" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "follows_select_public" on public.follows
  for select to anon, authenticated using (true);
create policy "follows_insert_owner" on public.follows
  for insert to authenticated
  with check ((select auth.uid()) = follower_id);
create policy "follows_delete_owner" on public.follows
  for delete to authenticated
  using ((select auth.uid()) = follower_id);

create policy "posts_select_public" on public.posts
  for select to anon, authenticated using (deleted_at is null);
-- All post writes go through SECURITY DEFINER RPCs so counters cannot be spoofed.

create policy "post_media_select_public" on public.post_media
  for select to anon, authenticated using (
    exists (select 1 from public.posts p where p.id = post_id and p.deleted_at is null)
  );

create policy "hashtags_select_public" on public.hashtags
  for select to anon, authenticated using (true);
create policy "post_hashtags_select_public" on public.post_hashtags
  for select to anon, authenticated using (true);

create policy "likes_select_public" on public.likes
  for select to anon, authenticated using (true);
create policy "likes_insert_owner" on public.likes
  for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "likes_delete_owner" on public.likes
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Strict owner-only bookmarks & personalization affinities
create policy "bookmarks_select_owner" on public.bookmarks
  for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "bookmarks_insert_owner" on public.bookmarks
  for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "bookmarks_delete_owner" on public.bookmarks
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "affinities_select_owner" on public.user_topic_affinities
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "trending_select_public" on public.trending_snapshots
  for select to anon, authenticated using (true);

-- Explicit least-privilege table grants (safe regardless of Data API defaults)
grant select on public.profiles, public.follows, public.posts, public.post_media,
  public.hashtags, public.post_hashtags, public.likes, public.trending_snapshots
  to anon, authenticated;

grant update (handle, display_name, bio) on public.profiles to authenticated;
grant insert, delete on public.follows, public.likes to authenticated;
grant select, insert, delete on public.bookmarks to authenticated;
grant select on public.user_topic_affinities to authenticated;

-- Revoke PUBLIC/anon execution on all SECURITY DEFINER RPCs, then grant to authenticated only
revoke execute on function public.create_post_atomic(uuid, text, uuid, uuid, text[]) from public, anon;
revoke execute on function public.toggle_like(uuid, uuid) from public, anon;
revoke execute on function public.toggle_bookmark(uuid, uuid) from public, anon;
revoke execute on function public.toggle_repost(uuid, uuid) from public, anon;
revoke execute on function public.toggle_follow(uuid, uuid) from public, anon;
revoke execute on function public.soft_delete_post(uuid, uuid) from public, anon;

grant execute on function public.create_post_atomic(uuid, text, uuid, uuid, text[]) to authenticated;
grant execute on function public.toggle_like(uuid, uuid) to authenticated;
grant execute on function public.toggle_bookmark(uuid, uuid) to authenticated;
grant execute on function public.toggle_repost(uuid, uuid) to authenticated;
grant execute on function public.toggle_follow(uuid, uuid) to authenticated;
grant execute on function public.soft_delete_post(uuid, uuid) to authenticated;

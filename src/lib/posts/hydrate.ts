import type { SupabaseClient } from "@supabase/supabase-js";
import type { PostAuthorDTO, PostDTO, QuotedPostDTO } from "@/lib/types/domain";
import { extractHashtags } from "@/lib/text/hashtags";

export interface RawPostRow {
  id: string;
  author_id: string;
  body: string | null;
  reply_to_id: string | null;
  root_post_id: string | null;
  repost_of_id: string | null;
  quote_of_id: string | null;
  likes_count: number;
  replies_count: number;
  reposts_count: number;
  quotes_count: number;
  bookmarks_count: number;
  created_at: string;
}

interface RawProfileRow {
  id: string;
  handle: string;
  display_name: string;
  avatar_url: string | null;
}

function toAuthorDTO(profile: RawProfileRow | undefined, fallbackId: string): PostAuthorDTO {
  if (!profile) {
    return {
      id: fallbackId,
      handle: "deleted_user",
      displayName: "Deleted User",
      avatarUrl: null,
    };
  }
  return {
    id: profile.id,
    handle: String(profile.handle),
    displayName: profile.display_name,
    avatarUrl: profile.avatar_url,
  };
}

/**
 * Batch-hydrates raw `posts` rows into complete `PostDTO`s with authors,
 * repost targets, quote targets, and viewer engagement state — avoiding N+1 queries.
 */
export async function hydratePosts(
  supabase: SupabaseClient,
  rows: RawPostRow[],
  viewerId: string | null,
  reasonsByPostId?: Map<string, string>
): Promise<PostDTO[]> {
  if (rows.length === 0) return [];

  // 1. Collect repost target IDs and fetch missing target posts
  const rowMap = new Map<string, RawPostRow>(rows.map((r) => [r.id, r]));
  const missingTargetIds = new Set<string>();

  for (const row of rows) {
    if (row.repost_of_id && !rowMap.has(row.repost_of_id)) {
      missingTargetIds.add(row.repost_of_id);
    }
  }

  if (missingTargetIds.size > 0) {
    const { data: targets } = await supabase
      .from("posts")
      .select(
        "id, author_id, body, reply_to_id, root_post_id, repost_of_id, quote_of_id, likes_count, replies_count, reposts_count, quotes_count, bookmarks_count, created_at"
      )
      .in("id", Array.from(missingTargetIds))
      .is("deleted_at", null);

    for (const t of (targets ?? []) as RawPostRow[]) {
      rowMap.set(t.id, t);
    }
  }

  // 2. Collect quote target IDs across effective posts
  const quoteIds = new Set<string>();
  const effectivePairs: Array<{ display: RawPostRow; repostedById: string | null; timelineAt: string }> = [];

  for (const row of rows) {
    if (row.repost_of_id) {
      const target = rowMap.get(row.repost_of_id);
      if (!target || target.body === null) continue;
      if (target.quote_of_id && !rowMap.has(target.quote_of_id)) {
        quoteIds.add(target.quote_of_id);
      }
      effectivePairs.push({ display: target, repostedById: row.author_id, timelineAt: row.created_at });
    } else if (row.body !== null) {
      if (row.quote_of_id && !rowMap.has(row.quote_of_id)) {
        quoteIds.add(row.quote_of_id);
      }
      effectivePairs.push({ display: row, repostedById: null, timelineAt: row.created_at });
    }
  }

  if (quoteIds.size > 0) {
    const { data: quotes } = await supabase
      .from("posts")
      .select(
        "id, author_id, body, reply_to_id, root_post_id, repost_of_id, quote_of_id, likes_count, replies_count, reposts_count, quotes_count, bookmarks_count, created_at"
      )
      .in("id", Array.from(quoteIds))
      .is("deleted_at", null);

    for (const q of (quotes ?? []) as RawPostRow[]) {
      rowMap.set(q.id, q);
    }
  }

  // 3. Batch-fetch all referenced author profiles
  const authorIds = new Set<string>();
  for (const pair of effectivePairs) {
    authorIds.add(pair.display.author_id);
    if (pair.repostedById) authorIds.add(pair.repostedById);
    if (pair.display.quote_of_id) {
      const q = rowMap.get(pair.display.quote_of_id);
      if (q) authorIds.add(q.author_id);
    }
  }

  const profileMap = new Map<string, RawProfileRow>();
  if (authorIds.size > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, handle, display_name, avatar_url")
      .in("id", Array.from(authorIds));

    for (const p of (profiles ?? []) as RawProfileRow[]) {
      profileMap.set(p.id, p);
    }
  }

  // 4. Batch-fetch viewer engagement flags (likes, bookmarks, reposts)
  const effectiveIds = Array.from(new Set(effectivePairs.map((p) => p.display.id)));
  const likedSet = new Set<string>();
  const bookmarkedSet = new Set<string>();
  const repostedSet = new Set<string>();

  if (viewerId && effectiveIds.length > 0) {
    const [likesRes, bookmarksRes, repostsRes] = await Promise.all([
      supabase
        .from("likes")
        .select("post_id")
        .eq("user_id", viewerId)
        .in("post_id", effectiveIds),
      supabase
        .from("bookmarks")
        .select("post_id")
        .eq("user_id", viewerId)
        .in("post_id", effectiveIds),
      supabase
        .from("posts")
        .select("repost_of_id")
        .eq("author_id", viewerId)
        .is("deleted_at", null)
        .in("repost_of_id", effectiveIds),
    ]);

    for (const row of likesRes.data ?? []) likedSet.add(row.post_id as string);
    for (const row of bookmarksRes.data ?? []) bookmarkedSet.add(row.post_id as string);
    for (const row of repostsRes.data ?? []) {
      if (row.repost_of_id) repostedSet.add(row.repost_of_id as string);
    }
  }

  // 5. Map to DTOs
  return effectivePairs.map(({ display, repostedById, timelineAt }) => {
    let quoteOf: QuotedPostDTO | null = null;
    if (display.quote_of_id) {
      const q = rowMap.get(display.quote_of_id);
      if (q && q.body !== null) {
        quoteOf = {
          id: q.id,
          author: toAuthorDTO(profileMap.get(q.author_id), q.author_id),
          body: q.body,
          createdAt: q.created_at,
        };
      }
    }

    const body = display.body ?? "";
    const reason = reasonsByPostId?.get(display.id);

    return {
      id: display.id,
      author: toAuthorDTO(profileMap.get(display.author_id), display.author_id),
      body,
      replyToId: display.reply_to_id,
      rootPostId: display.root_post_id,
      quoteOf,
      repostedBy: repostedById
        ? toAuthorDTO(profileMap.get(repostedById), repostedById)
        : null,
      timelineAt,
      createdAt: display.created_at,
      counts: {
        likes: display.likes_count,
        replies: display.replies_count,
        reposts: display.reposts_count,
        quotes: display.quotes_count,
        bookmarks: display.bookmarks_count,
      },
      viewer: {
        liked: likedSet.has(display.id),
        reposted: repostedSet.has(display.id),
        bookmarked: bookmarkedSet.has(display.id),
      },
      media: [], // Phase 2: populate from post_media + Cloudflare R2 URLs
      hashtags: extractHashtags(body),
      ...(reason ? { reason } : {}),
    };
  });
}

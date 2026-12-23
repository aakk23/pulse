export interface ProfileDTO {
  id: string;
  handle: string;
  displayName: string;
  bio: string;
  avatarUrl: string | null;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  createdAt: string;
  isFollowing?: boolean;
  isSelf?: boolean;
}

export interface PostAuthorDTO {
  id: string;
  handle: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface PostCountsDTO {
  likes: number;
  replies: number;
  reposts: number;
  quotes: number;
  bookmarks: number;
}

export interface ViewerPostStateDTO {
  liked: boolean;
  reposted: boolean;
  bookmarked: boolean;
}

/** Reserved for Phase 2 Cloudflare R2 image/video attachments. */
export interface PostMediaDTO {
  id: string;
  mediaType: "image" | "video" | "gif";
  url: string;
  width: number | null;
  height: number | null;
  durationMs: number | null;
  blurhash: string | null;
  altText: string;
}

export interface QuotedPostDTO {
  id: string;
  author: PostAuthorDTO;
  body: string;
  createdAt: string;
}

export interface PostDTO {
  id: string;
  author: PostAuthorDTO;
  body: string;
  replyToId: string | null;
  rootPostId: string | null;
  quoteOf: QuotedPostDTO | null;
  /** Set when this feed item is a pure repost surfaced in a timeline. */
  repostedBy: PostAuthorDTO | null;
  /** Timestamp used for chronological ordering (repost created_at if repost). */
  timelineAt: string;
  createdAt: string;
  counts: PostCountsDTO;
  viewer: ViewerPostStateDTO;
  media: PostMediaDTO[];
  hashtags: string[];
  reason?: string;
}

export interface TrendingHashtagDTO {
  tag: string;
  score: number;
  velocity1h: number;
  postCount24h: number;
  rank: number;
}

export interface TrendingResponseDTO {
  hashtags: TrendingHashtagDTO[];
  posts: PostDTO[];
  computedAt: string | null;
  source: "redis" | "postgres" | "empty";
}

export interface ThreadDTO {
  ancestors: PostDTO[];
  post: PostDTO;
  replies: PostDTO[];
}

export interface ApiSuccess<T> {
  data: T;
  nextCursor?: string | null;
  meta?: Record<string, unknown>;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

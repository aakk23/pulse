const MAX_HASHTAGS_PER_POST = 10;

export interface TextSegment {
  type: "text" | "hashtag" | "mention";
  value: string;
  normalized?: string;
}

const TOKEN_REGEX = /((?:^|[\s([{"'])([#@][a-zA-Z0-9_]{1,64}))/g;
const HASHTAG_VALID_REGEX = /^[a-zA-Z0-9_]{1,64}$/;

/**
 * Extracts unique lowercase hashtags from a post body.
 * Skips pure-numeric tags like "#123" and URL fragments.
 */
export function extractHashtags(body: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];

  for (const segment of tokenizePostBody(body)) {
    if (segment.type !== "hashtag" || !segment.normalized) continue;
    const tag = segment.normalized;
    if (!HASHTAG_VALID_REGEX.test(tag)) continue;
    if (/^\d+$/.test(tag)) continue;
    if (seen.has(tag)) continue;
    seen.add(tag);
    tags.push(tag);
    if (tags.length >= MAX_HASHTAGS_PER_POST) break;
  }

  return tags;
}

/**
 * Extracts unique lowercase @mentions (valid handle length 3..24).
 */
export function extractMentions(body: string): string[] {
  const seen = new Set<string>();
  const mentions: string[] = [];

  for (const segment of tokenizePostBody(body)) {
    if (segment.type !== "mention" || !segment.normalized) continue;
    if (!/^[a-z0-9_]{3,24}$/.test(segment.normalized)) continue;
    if (seen.has(segment.normalized)) continue;
    seen.add(segment.normalized);
    mentions.push(segment.normalized);
  }

  return mentions;
}

/**
 * Splits post text into safe plain-text, hashtag, and mention tokens for React rendering.
 * Never produces HTML strings.
 */
export function tokenizePostBody(body: string): TextSegment[] {
  if (!body) return [];

  const segments: TextSegment[] = [];
  let lastIndex = 0;

  TOKEN_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = TOKEN_REGEX.exec(body)) !== null) {
    const fullMatch = match[0];
    const token = match[2];
    if (!token) continue;

    const tokenOffset = fullMatch.length - token.length;
    const tokenStart = match.index + tokenOffset;

    if (tokenStart > lastIndex) {
      segments.push({ type: "text", value: body.slice(lastIndex, tokenStart) });
    }

    const prefix = token[0];
    const rawName = token.slice(1);
    const normalized = rawName.toLowerCase();

    if (prefix === "#" && HASHTAG_VALID_REGEX.test(rawName) && !/^\d+$/.test(rawName)) {
      segments.push({ type: "hashtag", value: token, normalized });
    } else if (prefix === "@" && /^[a-zA-Z0-9_]{3,24}$/.test(rawName)) {
      segments.push({ type: "mention", value: token, normalized });
    } else {
      segments.push({ type: "text", value: token });
    }

    lastIndex = tokenStart + token.length;
  }

  if (lastIndex < body.length) {
    segments.push({ type: "text", value: body.slice(lastIndex) });
  }

  return segments;
}

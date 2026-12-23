import { REC_CONFIG } from "./config";
import type { ScoredCandidate } from "./scorer";

export interface DiversityOptions {
  maxConsecutivePerAuthor?: number;
  maxPerAuthorPerPage?: number;
  pageSize?: number;
}

/**
 * Greedily re-orders scored candidates to enforce author diversity:
 * - At most `maxConsecutivePerAuthor` back-to-back posts from the same author
 * - At most `maxPerAuthorPerPage` posts from the same author per page
 *
 * Deferred items are appended in score order only if no diverse candidate remains
 * (never returns a shorter feed unnecessarily).
 */
export function applyAuthorDiversity(
  ranked: ScoredCandidate[],
  options?: DiversityOptions
): ScoredCandidate[] {
  const maxConsecutive =
    options?.maxConsecutivePerAuthor ?? REC_CONFIG.diversity.maxConsecutivePerAuthor;
  const maxPerPage =
    options?.maxPerAuthorPerPage ?? REC_CONFIG.diversity.maxPerAuthorPerPage;
  const pageSize = options?.pageSize ?? REC_CONFIG.diversity.pageSize;

  const pool = [...ranked];
  const output: ScoredCandidate[] = [];

  while (pool.length > 0) {
    const pageStart = Math.floor(output.length / pageSize) * pageSize;
    const currentPageCounts = new Map<string, number>();

    for (let i = pageStart; i < output.length; i++) {
      const aid = output[i]!.candidate.authorId;
      currentPageCounts.set(aid, (currentPageCounts.get(aid) ?? 0) + 1);
    }

    let pickedIndex = -1;

    for (let i = 0; i < pool.length; i++) {
      const authorId = pool[i]!.candidate.authorId;
      const countInPage = currentPageCounts.get(authorId) ?? 0;
      if (countInPage >= maxPerPage) continue;

      let consecutive = 0;
      for (let j = output.length - 1; j >= 0 && j >= output.length - maxConsecutive; j--) {
        if (output[j]!.candidate.authorId === authorId) consecutive++;
        else break;
      }
      if (consecutive >= maxConsecutive) continue;

      pickedIndex = i;
      break;
    }

    // Fallback: relax diversity constraints if only non-diverse items remain
    if (pickedIndex === -1) {
      pickedIndex = 0;
    }

    const [picked] = pool.splice(pickedIndex, 1);
    if (picked) output.push(picked);
  }

  return output;
}

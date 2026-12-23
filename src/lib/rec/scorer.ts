import { REC_CONFIG } from "./config";

export interface CandidatePost {
  id: string;
  authorId: string;
  createdAt: string;
  likesCount: number;
  repliesCount: number;
  repostsCount: number;
  quotesCount: number;
  bookmarksCount: number;
  inNetwork: boolean;
  /** Maximum matching hashtag affinity score for this viewer (0 if none). */
  topicAffinity: number;
  /** Number of accounts the viewer follows who liked this post. */
  socialProofCount: number;
  /** Whether the post came from the global trending pool. */
  fromTrending: boolean;
}

export interface ScoredCandidate {
  candidate: CandidatePost;
  score: number;
  reason?: string;
}

/**
 * Pure heuristic scoring function for "For You" ranking.
 * Engagement counts are log-dampened so mega-viral posts don't drown out rising conversations.
 */
export function scoreCandidate(
  candidate: CandidatePost,
  nowMs: number = Date.now()
): ScoredCandidate {
  const { weights, socialProofCap, gravityShiftHours, gravityExponent } = REC_CONFIG;

  const createdMs = new Date(candidate.createdAt).getTime();
  const ageHours = Number.isNaN(createdMs)
    ? 72
    : Math.max(0, (nowMs - createdMs) / 3_600_000);

  const engagementValue =
    weights.like * Math.log1p(Math.max(0, candidate.likesCount)) +
    weights.bookmark * Math.log1p(Math.max(0, candidate.bookmarksCount)) +
    weights.repost * Math.log1p(Math.max(0, candidate.repostsCount)) +
    weights.quote * Math.log1p(Math.max(0, candidate.quotesCount)) +
    weights.reply * Math.log1p(Math.max(0, candidate.repliesCount));

  const socialProofValue =
    weights.socialProofPerFollow *
    Math.min(socialProofCap, Math.max(0, candidate.socialProofCount));

  const inNetworkValue = candidate.inNetwork ? weights.inNetworkBoost : 0;
  const affinityValue =
    weights.topicAffinityBoost * Math.log1p(Math.max(0, candidate.topicAffinity));

  const numerator = 1 + engagementValue + socialProofValue + inNetworkValue + affinityValue;
  const denominator = Math.pow(ageHours + gravityShiftHours, gravityExponent);

  const score = numerator / denominator;

  let reason: string | undefined;
  if (candidate.socialProofCount > 0) {
    reason =
      candidate.socialProofCount === 1
        ? "Liked by someone you follow"
        : `Liked by ${candidate.socialProofCount} people you follow`;
  } else if (!candidate.inNetwork && candidate.topicAffinity > 0) {
    reason = "Based on topics you engage with";
  } else if (!candidate.inNetwork && candidate.fromTrending) {
    reason = "Trending on Pulse";
  }

  return { candidate, score, reason };
}

export function scoreAndSortCandidates(
  candidates: CandidatePost[],
  nowMs: number = Date.now()
): ScoredCandidate[] {
  return candidates
    .map((c) => scoreCandidate(c, nowMs))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const tb = new Date(b.candidate.createdAt).getTime();
      const ta = new Date(a.candidate.createdAt).getTime();
      if (tb !== ta) return tb - ta;
      return b.candidate.id.localeCompare(a.candidate.id);
    });
}

/**
 * Tunable weights & limits for the heuristic "For You" recommendation engine.
 * Swap or A/B test these values without touching scorer or API code.
 */
export const REC_CONFIG = {
  weights: {
    like: 1.0,
    bookmark: 1.5,
    repost: 2.0,
    quote: 2.5,
    reply: 3.0,
    socialProofPerFollow: 2.0,
    inNetworkBoost: 1.8,
    topicAffinityBoost: 1.2,
  },
  socialProofCap: 5,
  gravityShiftHours: 2.0,
  gravityExponent: 1.5,
  candidateLimits: {
    inNetwork: 80,
    topicAffinity: 60,
    trending: 60,
    lookbackHours: 72,
    maxRankedSnapshot: 120,
  },
  diversity: {
    maxConsecutivePerAuthor: 2,
    maxPerAuthorPerPage: 3,
    pageSize: 20,
  },
  cache: {
    snapshotTtlSeconds: 300, // 5 minutes
  },
} as const;

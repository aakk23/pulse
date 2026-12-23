export interface TrendingInput {
  key: string;
  current1h: number;
  prev1h: number;
  baseline22hTotal: number;
  uniqueAuthors?: number;
  postCount24h?: number;
}

export interface TrendingScoredItem {
  key: string;
  score: number;
  velocity1h: number;
  postCount24h: number;
  rank: number;
}

/**
 * Computes a damped surge/velocity score so newly spiking topics beat steady baselines.
 * Hashtags with only a single author are heavily dampened to deter spam manipulation.
 */
export function computeSurgeScore(
  input: TrendingInput,
  options?: { requireMultiAuthor?: boolean }
): number {
  const velocity = Math.max(0, input.current1h) + 0.5 * Math.max(0, input.prev1h);
  if (velocity <= 0) return 0;

  const baselineHourlyAvg = Math.max(0, input.baseline22hTotal) / 22;
  const rawScore = velocity / Math.sqrt(Math.max(baselineHourlyAvg, 1) + 5);

  if (options?.requireMultiAuthor && input.uniqueAuthors !== undefined) {
    if (input.uniqueAuthors < 2) {
      return rawScore * 0.25;
    }
    const diversityBonus = Math.min(1.5, 0.8 + Math.log1p(input.uniqueAuthors) * 0.25);
    return rawScore * diversityBonus;
  }

  return rawScore;
}

export function rankTrendingItems(
  inputs: TrendingInput[],
  options?: { limit?: number; requireMultiAuthor?: boolean }
): TrendingScoredItem[] {
  const limit = options?.limit ?? 20;

  return inputs
    .map((input) => ({
      key: input.key,
      score: Number(computeSurgeScore(input, options).toFixed(4)),
      velocity1h: Number(input.current1h.toFixed(2)),
      postCount24h: input.postCount24h ?? Math.round(input.current1h + input.prev1h + input.baseline22hTotal),
      rank: 0,
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || b.velocity1h - a.velocity1h)
    .slice(0, limit)
    .map((item, idx) => ({ ...item, rank: idx + 1 }));
}

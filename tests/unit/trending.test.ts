import { describe, expect, it } from "vitest";
import { computeSurgeScore, rankTrendingItems } from "@/lib/trending/score";

describe("trending surge scoring", () => {
  it("ranks newly spiking topic ahead of steady high-baseline topic", () => {
    const ranked = rankTrendingItems(
      [
        { key: "steady", current1h: 20, prev1h: 20, baseline22hTotal: 440, uniqueAuthors: 10 },
        { key: "spike", current1h: 25, prev1h: 10, baseline22hTotal: 15, uniqueAuthors: 8 },
      ],
      { requireMultiAuthor: true }
    );

    expect(ranked[0]?.key).toBe("spike");
    expect(ranked[0]?.rank).toBe(1);
  });

  it("dampens single-author spam hashtags", () => {
    const singleAuthor = computeSurgeScore(
      { key: "spam", current1h: 30, prev1h: 5, baseline22hTotal: 0, uniqueAuthors: 1 },
      { requireMultiAuthor: true }
    );
    const multiAuthor = computeSurgeScore(
      { key: "real", current1h: 30, prev1h: 5, baseline22hTotal: 0, uniqueAuthors: 6 },
      { requireMultiAuthor: true }
    );

    expect(multiAuthor).toBeGreaterThan(singleAuthor * 3);
  });

  it("excludes zero-velocity items", () => {
    const ranked = rankTrendingItems([
      { key: "dead", current1h: 0, prev1h: 0, baseline22hTotal: 100 },
    ]);
    expect(ranked).toHaveLength(0);
  });
});

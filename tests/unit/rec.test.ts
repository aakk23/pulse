import { describe, expect, it } from "vitest";
import { applyAuthorDiversity } from "@/lib/rec/diversity";
import { scoreAndSortCandidates, scoreCandidate, type CandidatePost } from "@/lib/rec/scorer";

const NOW = new Date("2026-12-23T12:00:00Z").getTime();

function makePost(overrides: Partial<CandidatePost> = {}): CandidatePost {
  return {
    id: overrides.id ?? "post-1",
    authorId: overrides.authorId ?? "author-a",
    createdAt: overrides.createdAt ?? new Date(NOW - 3_600_000).toISOString(),
    likesCount: 0,
    repliesCount: 0,
    repostsCount: 0,
    quotesCount: 0,
    bookmarksCount: 0,
    inNetwork: false,
    topicAffinity: 0,
    socialProofCount: 0,
    fromTrending: false,
    ...overrides,
  };
}

describe("recommendation scorer", () => {
  it("weights replies and quotes higher than equal likes", () => {
    const likes = scoreCandidate(makePost({ id: "l", likesCount: 5 }), NOW).score;
    const replies = scoreCandidate(makePost({ id: "r", repliesCount: 5 }), NOW).score;
    const quotes = scoreCandidate(makePost({ id: "q", quotesCount: 5 }), NOW).score;
    const bookmarks = scoreCandidate(makePost({ id: "b", bookmarksCount: 5 }), NOW).score;

    expect(replies).toBeGreaterThan(quotes);
    expect(quotes).toBeGreaterThan(bookmarks);
    expect(bookmarks).toBeGreaterThan(likes);
  });

  it("applies gravity time decay to older identical posts", () => {
    const fresh = scoreCandidate(
      makePost({ id: "fresh", createdAt: new Date(NOW - 1 * 3_600_000).toISOString(), likesCount: 10 }),
      NOW
    ).score;
    const old = scoreCandidate(
      makePost({ id: "old", createdAt: new Date(NOW - 24 * 3_600_000).toISOString(), likesCount: 10 }),
      NOW
    ).score;

    expect(fresh).toBeGreaterThan(old);
  });

  it("boosts social proof and tags explanation reason", () => {
    const plain = scoreCandidate(makePost({ id: "p1", likesCount: 2 }), NOW);
    const boosted = scoreCandidate(
      makePost({ id: "p2", likesCount: 2, socialProofCount: 2 }),
      NOW
    );

    expect(boosted.score).toBeGreaterThan(plain.score);
    expect(boosted.reason).toBe("Liked by 2 people you follow");
  });

  it("enforces author diversity caps per page and consecutively", () => {
    const spammy = Array.from({ length: 6 }, (_, i) =>
      makePost({ id: `a-${i}`, authorId: "author-a", likesCount: 100 - i })
    );
    const others = ["author-b", "author-c", "author-d", "author-e"].map((aid, i) =>
      makePost({ id: `${aid}-${i}`, authorId: aid, likesCount: 10 })
    );

    const ranked = scoreAndSortCandidates([...spammy, ...others], NOW);
    const diverse = applyAuthorDiversity(ranked, {
      maxConsecutivePerAuthor: 2,
      maxPerAuthorPerPage: 3,
      pageSize: 6,
    });

    const firstPage = diverse.slice(0, 6);
    const authorACount = firstPage.filter((x) => x.candidate.authorId === "author-a").length;
    expect(authorACount).toBeLessThanOrEqual(3);

    // No 3 consecutive posts from same author
    for (let i = 2; i < firstPage.length; i++) {
      const triple =
        firstPage[i]!.candidate.authorId === firstPage[i - 1]!.candidate.authorId &&
        firstPage[i]!.candidate.authorId === firstPage[i - 2]!.candidate.authorId;
      expect(triple).toBe(false);
    }
  });
});

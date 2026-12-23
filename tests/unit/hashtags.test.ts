import { describe, expect, it } from "vitest";
import { extractHashtags, extractMentions, tokenizePostBody } from "@/lib/text/hashtags";

describe("hashtag & mention parsing", () => {
  it("extracts unique lowercase hashtags and ignores pure numbers", () => {
    const tags = extractHashtags(
      "Shipping #Pulse today with #TypeScript, #pulse, #123 and #Postgres!"
    );
    expect(tags).toEqual(["pulse", "typescript", "postgres"]);
  });

  it("caps hashtags at 10 per post", () => {
    const body = Array.from({ length: 15 }, (_, i) => `#tag${i}`).join(" ");
    expect(extractHashtags(body)).toHaveLength(10);
  });

  it("does not treat URL fragments as hashtags", () => {
    const tags = extractHashtags("Check https://example.com/docs#section and #real");
    expect(tags).toEqual(["real"]);
  });

  it("extracts valid mentions and skips short handles", () => {
    const mentions = extractMentions("Hey @alice and @ab and @Bob_99!");
    expect(mentions).toEqual(["alice", "bob_99"]);
  });

  it("tokenizes text into safe structured segments", () => {
    const segments = tokenizePostBody("Hello @alice check #nextjs");
    expect(segments.some((s) => s.type === "mention" && s.normalized === "alice")).toBe(true);
    expect(segments.some((s) => s.type === "hashtag" && s.normalized === "nextjs")).toBe(true);
  });
});

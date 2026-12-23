import { describe, expect, it } from "vitest";
import {
  decodeSnapshotCursor,
  decodeTimeCursor,
  encodeSnapshotCursor,
  encodeTimeCursor,
} from "@/lib/api/cursor";
import { createPostSchema, handleSchema } from "@/lib/api/validation";

describe("cursors & validation", () => {
  it("round-trips time cursor and rejects malformed cursors", () => {
    const original = {
      t: "2026-12-23T12:00:00.000Z",
      id: "123e4567-e89b-12d3-a456-426614174000",
    };
    const encoded = encodeTimeCursor(original);
    expect(decodeTimeCursor(encoded)).toEqual(original);
    expect(() => decodeTimeCursor("not-a-valid-cursor")).toThrow();
  });

  it("round-trips snapshot cursor and rejects negative offsets", () => {
    const original = { s: "abc123def456", o: 20 };
    expect(decodeSnapshotCursor(encodeSnapshotCursor(original))).toEqual(original);
    const bad = Buffer.from(JSON.stringify({ s: "abc123", o: -5 })).toString("base64url");
    expect(() => decodeSnapshotCursor(bad)).toThrow();
  });

  it("enforces 280-char limit and trims whitespace on posts", () => {
    expect(createPostSchema.parse({ body: "  Hello world  " }).body).toBe("Hello world");
    expect(createPostSchema.safeParse({ body: "   " }).success).toBe(false);
    expect(createPostSchema.safeParse({ body: "a".repeat(280) }).success).toBe(true);
    expect(createPostSchema.safeParse({ body: "a".repeat(281) }).success).toBe(false);
  });

  it("validates handles", () => {
    expect(handleSchema.safeParse("pulse_dev").success).toBe(true);
    expect(handleSchema.safeParse("ab").success).toBe(false);
    expect(handleSchema.safeParse("bad handle!").success).toBe(false);
  });
});

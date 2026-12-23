import { badRequest } from "./errors";

export interface TimeCursor {
  t: string; // ISO timestamp
  id: string; // UUID
}

export interface SnapshotCursor {
  s: string; // Redis snapshot ID
  o: number; // Offset inside ranked ID list
}

function toBase64Url(input: string): string {
  return Buffer.from(input, "utf8").toString("base64url");
}

function fromBase64Url(input: string): string {
  return Buffer.from(input, "base64url").toString("utf8");
}

export function encodeTimeCursor(cursor: TimeCursor): string {
  return toBase64Url(JSON.stringify(cursor));
}

export function decodeTimeCursor(raw: string | null | undefined): TimeCursor | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(fromBase64Url(raw)) as Partial<TimeCursor>;
    if (
      typeof parsed.t !== "string" ||
      typeof parsed.id !== "string" ||
      Number.isNaN(Date.parse(parsed.t)) ||
      !/^[0-9a-f-]{36}$/i.test(parsed.id)
    ) {
      throw new Error("Invalid time cursor shape");
    }
    return { t: parsed.t, id: parsed.id };
  } catch {
    throw badRequest("Invalid pagination cursor");
  }
}

export function encodeSnapshotCursor(cursor: SnapshotCursor): string {
  return toBase64Url(JSON.stringify(cursor));
}

export function decodeSnapshotCursor(
  raw: string | null | undefined
): SnapshotCursor | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(fromBase64Url(raw)) as Partial<SnapshotCursor>;
    if (
      typeof parsed.s !== "string" ||
      parsed.s.length < 4 ||
      parsed.s.length > 64 ||
      typeof parsed.o !== "number" ||
      !Number.isInteger(parsed.o) ||
      parsed.o < 0 ||
      parsed.o > 1000
    ) {
      throw new Error("Invalid snapshot cursor shape");
    }
    return { s: parsed.s, o: parsed.o };
  } catch {
    throw badRequest("Invalid feed cursor");
  }
}

import { timingSafeEqual } from "node:crypto";
import { unauthorized, serviceUnavailable } from "@/lib/api/errors";
import { fail, ok } from "@/lib/api/response";
import { recomputeTrending } from "@/lib/trending/compute";

function verifySecret(provided: string | null, expected: string): boolean {
  if (!provided) return false;
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  try {
    const expected = process.env.CRON_SECRET;
    if (!expected) {
      throw serviceUnavailable("CRON_SECRET is not configured");
    }

    const header = request.headers.get("authorization");
    const token = header?.toLowerCase().startsWith("bearer ")
      ? header.slice(7).trim()
      : null;

    if (!verifySecret(token, expected)) {
      throw unauthorized("Invalid cron secret");
    }

    const result = await recomputeTrending();
    return ok(result);
  } catch (err) {
    return fail(err);
  }
}

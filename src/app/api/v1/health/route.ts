import { ok } from "@/lib/api/response";
import { isRedisConfigured, isSupabaseConfigured } from "@/lib/utils";

export async function GET() {
  return ok({
    status: "ok",
    timestamp: new Date().toISOString(),
    services: {
      supabase: isSupabaseConfigured(),
      redis: isRedisConfigured(),
    },
  });
}

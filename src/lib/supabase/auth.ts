import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { unauthorized } from "@/lib/api/errors";
import { createSupabaseServerClient } from "./server";

export interface AuthContext {
  user: User;
  supabase: SupabaseClient;
}

/**
 * Resolves the authenticated user from either:
 * 1. `Authorization: Bearer <access_token>` (for future native mobile apps)
 * 2. Supabase Auth SSR cookies (for Web / PWA)
 */
export async function getOptionalAuth(request?: Request): Promise<AuthContext | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;

  const authHeader = request?.headers.get("authorization");
  if (authHeader?.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (!token) return null;

    const bearerClient = createClient(url, anonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data, error } = await bearerClient.auth.getUser(token);
    if (error || !data.user) return null;
    return { user: data.user, supabase: bearerClient };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return { user: data.user, supabase };
}

export async function requireAuth(request?: Request): Promise<AuthContext> {
  const ctx = await getOptionalAuth(request);
  if (!ctx) throw unauthorized();
  return ctx;
}

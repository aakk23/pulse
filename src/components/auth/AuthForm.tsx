"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Activity } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/utils";
import { useToast } from "@/components/ui/ToastProvider";

interface AuthFormProps {
  mode: "login" | "signup";
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [handle, setHandle] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSignup = mode === "signup";
  const configured = isSupabaseConfigured();

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!configured) {
      setError("Supabase environment variables are not configured yet.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const supabase = createSupabaseBrowserClient();

      if (isSignup) {
        const cleanHandle = handle.trim().toLowerCase();
        if (!/^[a-z0-9_]{3,24}$/.test(cleanHandle)) {
          throw new Error("Handle must be 3–24 letters, numbers, or underscores");
        }

        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              handle: cleanHandle,
              display_name: displayName.trim() || cleanHandle,
            },
          },
        });
        if (signUpErr) throw signUpErr;

        if (!data.session) {
          showToast("Check your email to confirm your account");
          router.push("/login");
          return;
        }
      } else {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInErr) throw signInErr;
      }

      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleOAuth() {
    if (!configured) {
      setError("Supabase environment variables are not configured yet.");
      return;
    }
    setError(null);
    const supabase = createSupabaseBrowserClient();
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (oauthErr) setError(oauthErr.message);
  }

  return (
    <div className="px-6 py-12 max-w-sm mx-auto">
      <div className="flex items-center gap-2.5 mb-6">
        <span className="w-9 h-9 rounded-xl bg-[var(--accent)] text-white flex items-center justify-center">
          <Activity className="w-5 h-5" />
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight">
          {isSignup ? "Join Pulse" : "Sign in to Pulse"}
        </h1>
      </div>

      {!configured && (
        <div className="mb-4 p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs">
          Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to <code>.env.local</code> to
          enable authentication.
        </div>
      )}

      <button
        type="button"
        onClick={() => void handleGoogleOAuth()}
        className="w-full py-2.5 px-4 rounded-full border border-[var(--border)] hover:bg-[var(--surface-hover)] font-semibold text-sm transition cursor-pointer"
      >
        Continue with Google
      </button>

      <div className="my-5 flex items-center gap-3 text-xs text-[var(--muted)]">
        <span className="flex-1 h-px bg-[var(--border)]" />
        <span>or</span>
        <span className="flex-1 h-px bg-[var(--border)]" />
      </div>

      <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-3.5">
        {isSignup && (
          <>
            <div>
              <label className="block text-xs font-medium text-[var(--muted)] mb-1">
                Handle
              </label>
              <input
                type="text"
                required
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="your_handle"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] focus:border-[var(--accent)] outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--muted)] mb-1">
                Display name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your Name"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] focus:border-[var(--accent)] outline-none text-sm"
              />
            </div>
          </>
        )}

        <div>
          <label className="block text-xs font-medium text-[var(--muted)] mb-1">
            Email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] focus:border-[var(--accent)] outline-none text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--muted)] mb-1">
            Password
          </label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] focus:border-[var(--accent)] outline-none text-sm"
          />
        </div>

        {error && <p className="text-xs text-[var(--danger)]">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 px-4 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 text-white font-semibold text-sm transition cursor-pointer"
        >
          {submitting
            ? "Please wait…"
            : isSignup
              ? "Create account"
              : "Sign in"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--muted)]">
        {isSignup ? (
          <>
            Already have an account?{" "}
            <Link href="/login" className="text-[var(--accent)] hover:underline">
              Sign in
            </Link>
          </>
        ) : (
          <>
            New to Pulse?{" "}
            <Link href="/signup" className="text-[var(--accent)] hover:underline">
              Create account
            </Link>
          </>
        )}
      </p>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/ToastProvider";

interface FollowButtonProps {
  handle: string;
  initialFollowing: boolean;
  isAuthenticated: boolean;
  compact?: boolean;
  onChange?: (following: boolean, followersCount: number) => void;
}

export function FollowButton({
  handle,
  initialFollowing,
  isAuthenticated,
  compact = false,
  onChange,
}: FollowButtonProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [following, setFollowing] = useState(initialFollowing);
  const [pending, setPending] = useState(false);

  async function toggle() {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    if (pending) return;

    const prev = following;
    setFollowing(!prev);
    setPending(true);
    try {
      const res = await fetch(`/api/v1/users/${encodeURIComponent(handle)}/follow`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || "Could not update follow");
      setFollowing(json.data.following);
      onChange?.(json.data.following, json.data.followersCount);
    } catch (err) {
      setFollowing(prev);
      showToast(err instanceof Error ? err.message : "Action failed", "error");
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void toggle()}
      disabled={pending}
      className={cn(
        "rounded-full font-semibold transition cursor-pointer shrink-0",
        compact ? "px-3 py-1 text-xs" : "px-4 py-1.5 text-sm",
        following
          ? "border border-[var(--border-strong)] text-[var(--fg)] hover:border-[var(--danger)] hover:text-[var(--danger)]"
          : "bg-[var(--fg)] text-[var(--bg)] hover:bg-[var(--accent)] hover:text-white"
      )}
    >
      {following ? "Following" : "Follow"}
    </button>
  );
}

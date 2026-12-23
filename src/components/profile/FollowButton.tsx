"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/ToastProvider";

interface FollowButtonProps {
  handle: string;
  initialFollowing: boolean;
  isAuthenticated: boolean;
  onChange?: (following: boolean, followersCount: number) => void;
}

export function FollowButton({
  handle,
  initialFollowing,
  isAuthenticated,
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
        "px-4 py-1.5 rounded-full text-sm font-semibold transition cursor-pointer",
        following
          ? "border border-[var(--border)] hover:border-[var(--danger)] hover:text-[var(--danger)]"
          : "bg-[var(--fg)] text-[var(--bg)] hover:opacity-90"
      )}
    >
      {following ? "Following" : "Follow"}
    </button>
  );
}

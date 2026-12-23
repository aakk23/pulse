"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar } from "lucide-react";
import type { ProfileDTO } from "@/lib/types/domain";
import { formatCompactCount } from "@/lib/text/format";
import { Avatar } from "@/components/ui/Avatar";
import { FollowButton } from "./FollowButton";

interface ProfileHeaderClientProps {
  profile: ProfileDTO;
  isAuthenticated: boolean;
}

export function ProfileHeaderClient({
  profile,
  isAuthenticated,
}: ProfileHeaderClientProps) {
  const [followersCount, setFollowersCount] = useState(profile.followersCount);

  const joined = new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
  }).format(new Date(profile.createdAt));

  return (
    <div className="rounded-3xl pulse-card overflow-hidden">
      {/* Subtle Gradient Banner */}
      <div className="h-24 bg-gradient-to-r from-[#ff563f]/25 via-[#f59e0b]/20 to-[#6366f1]/20 relative px-4 pt-3">
        <Link
          href="/"
          aria-label="Back to Stream"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full pulse-glass text-xs font-semibold hover:border-[var(--border-strong)] transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Stream
        </Link>
      </div>

      <div className="px-5 pb-5">
        <div className="flex items-end justify-between gap-4 -mt-10">
          <div className="p-1 rounded-[26px] bg-[var(--surface)]">
            <Avatar
              displayName={profile.displayName}
              handle={profile.handle}
              avatarUrl={profile.avatarUrl}
              size="lg"
            />
          </div>

          {profile.isSelf ? (
            <Link
              href="/settings/profile"
              className="px-4 py-1.5 rounded-full border border-[var(--border-strong)] hover:bg-[var(--surface-hover)] text-xs font-semibold transition"
            >
              Edit profile
            </Link>
          ) : (
            <FollowButton
              handle={profile.handle}
              initialFollowing={Boolean(profile.isFollowing)}
              isAuthenticated={isAuthenticated}
              onChange={(_, count) => setFollowersCount(count)}
            />
          )}
        </div>

        <div className="mt-3">
          <h1 className="text-2xl font-extrabold tracking-tight">
            {profile.displayName}
          </h1>
          <div className="text-sm text-[var(--muted)] font-mono-num">
            @{profile.handle}
          </div>
        </div>

        {profile.bio && (
          <p className="mt-3 text-[15px] leading-relaxed whitespace-pre-wrap break-words">
            {profile.bio}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[var(--muted)]">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            Joined {joined}
          </span>
          <span className="font-mono-num">
            <strong className="text-[var(--fg)]">
              {formatCompactCount(profile.postsCount)}
            </strong>{" "}
            posts
          </span>
          <Link
            href={`/${encodeURIComponent(profile.handle)}/following`}
            className="hover:underline font-mono-num"
          >
            <strong className="text-[var(--fg)]">
              {formatCompactCount(profile.followingCount)}
            </strong>{" "}
            following
          </Link>
          <Link
            href={`/${encodeURIComponent(profile.handle)}/followers`}
            className="hover:underline font-mono-num"
          >
            <strong className="text-[var(--fg)]">
              {formatCompactCount(followersCount)}
            </strong>{" "}
            followers
          </Link>
        </div>
      </div>
    </div>
  );
}

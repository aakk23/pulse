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
    month: "long",
    year: "numeric",
  }).format(new Date(profile.createdAt));

  return (
    <div>
      <div className="sticky top-0 z-30 bg-[var(--bg)]/85 backdrop-blur border-b border-[var(--border)] px-4 py-2.5 flex items-center gap-3">
        <Link
          href="/"
          aria-label="Back to Home"
          className="p-1.5 rounded-full hover:bg-[var(--surface-hover)] transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-lg font-extrabold leading-tight">
            {profile.displayName}
          </h1>
          <p className="text-xs text-[var(--muted)]">
            {formatCompactCount(profile.postsCount)} posts
          </p>
        </div>
      </div>

      <div className="px-4 py-5 border-b border-[var(--border)]">
        <div className="flex items-start justify-between gap-4">
          <Avatar
            displayName={profile.displayName}
            handle={profile.handle}
            avatarUrl={profile.avatarUrl}
            size="lg"
          />

          {profile.isSelf ? (
            <Link
              href="/settings/profile"
              className="px-4 py-1.5 rounded-full border border-[var(--border)] hover:bg-[var(--surface-hover)] text-sm font-semibold transition"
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
          <div className="text-xl font-extrabold">{profile.displayName}</div>
          <div className="text-sm text-[var(--muted)]">@{profile.handle}</div>
        </div>

        {profile.bio && (
          <p className="mt-3 text-[15px] whitespace-pre-wrap break-words">
            {profile.bio}
          </p>
        )}

        <div className="mt-3 flex items-center gap-1.5 text-xs text-[var(--muted)]">
          <Calendar className="w-3.5 h-3.5" />
          <span>Joined {joined}</span>
        </div>

        <div className="mt-3 flex items-center gap-5 text-sm">
          <Link
            href={`/${encodeURIComponent(profile.handle)}/following`}
            className="hover:underline"
          >
            <strong className="tabular-nums">
              {formatCompactCount(profile.followingCount)}
            </strong>{" "}
            <span className="text-[var(--muted)]">Following</span>
          </Link>
          <Link
            href={`/${encodeURIComponent(profile.handle)}/followers`}
            className="hover:underline"
          >
            <strong className="tabular-nums">
              {formatCompactCount(followersCount)}
            </strong>{" "}
            <span className="text-[var(--muted)]">Followers</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

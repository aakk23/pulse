"use client";

import { avatarGradientIndex, getInitials } from "@/lib/text/format";
import { cn } from "@/lib/utils";

const GRADIENTS = [
  "from-sky-500 to-blue-600",
  "from-emerald-500 to-teal-600",
  "from-violet-500 to-indigo-600",
  "from-rose-500 to-pink-600",
  "from-amber-500 to-orange-600",
  "from-cyan-500 to-sky-600",
];

interface AvatarProps {
  displayName: string;
  handle: string;
  avatarUrl?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZES = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-16 w-16 text-xl",
};

export function Avatar({
  displayName,
  handle,
  avatarUrl,
  size = "md",
  className,
}: AvatarProps) {
  if (avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={displayName}
        className={cn(
          "shrink-0 rounded-full object-cover border border-[var(--border)]",
          SIZES[size],
          className
        )}
      />
    );
  }

  const grad = GRADIENTS[avatarGradientIndex(handle)] ?? GRADIENTS[0];
  return (
    <div
      aria-hidden="true"
      className={cn(
        "shrink-0 rounded-full bg-gradient-to-br text-white font-semibold flex items-center justify-center select-none",
        grad,
        SIZES[size],
        className
      )}
    >
      {getInitials(displayName, handle)}
    </div>
  );
}

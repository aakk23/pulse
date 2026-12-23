"use client";

import { avatarGradientIndex, getInitials } from "@/lib/text/format";
import { cn } from "@/lib/utils";

const GRADIENTS = [
  "from-[#ff563f] via-[#ff7a45] to-[#f59e0b]",
  "from-[#10b981] via-[#14b8a6] to-[#06b6d4]",
  "from-[#6366f1] via-[#8b5cf6] to-[#d946ef]",
  "from-[#f43f5e] via-[#fb7185] to-[#f59e0b]",
  "from-[#f59e0b] via-[#fb923c] to-[#ef4444]",
  "from-[#0ea5e9] via-[#6366f1] to-[#8b5cf6]",
];

interface AvatarProps {
  displayName: string;
  handle: string;
  avatarUrl?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZES = {
  sm: "h-8 w-8 text-[11px] rounded-xl",
  md: "h-10 w-10 text-xs rounded-2xl",
  lg: "h-20 w-20 text-2xl rounded-3xl",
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
          "shrink-0 object-cover border border-[var(--border)]",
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
        "shrink-0 bg-gradient-to-br text-white font-bold tracking-tight flex items-center justify-center select-none shadow-sm",
        grad,
        SIZES[size],
        className
      )}
    >
      {getInitials(displayName, handle)}
    </div>
  );
}

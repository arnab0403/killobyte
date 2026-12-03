"use client";

import { useState } from "react";
import { User } from "lucide-react";
import Image from "next/image";

// Displays the Google profile image and falls back to an icon if loading fails.
export function UserAvatar({ name, avatarUrl, className = "size-9" }: {
  name: string;
  avatarUrl: string | null;
  className?: string;
}) {
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const visibleAvatarUrl = avatarUrl && avatarUrl !== failedAvatarUrl ? avatarUrl : null;

  // Marks only the failed URL so a later profile image can still load.
  function handleImageError() {
    setFailedAvatarUrl(avatarUrl);
  }

  return (
    <span className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent/10 ui-accent-ink ${className}`}>
      {visibleAvatarUrl ? (
        <Image
          src={visibleAvatarUrl}
          alt={`${name}'s avatar`}
          width={96}
          height={96}
          unoptimized
          onError={handleImageError}
          className="size-full object-cover"
        />
      ) : (
        <User role="img" aria-label={`${name}'s avatar`} className="size-4" />
      )}
    </span>
  );
}

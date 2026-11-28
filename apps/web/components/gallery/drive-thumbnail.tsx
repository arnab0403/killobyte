"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";

type DriveThumbnailProps = {
  src: string | null;
  alt: string;
  className?: string;
};

// Fills its parent with a Drive preview, or an icon when Google has no preview to give.
export function DriveThumbnail({ src, alt, className = "" }: DriveThumbnailProps) {
  const [hasFailed, setHasFailed] = useState(false);

  if (!src || hasFailed) {
    return (
      <span className="absolute inset-0 flex items-center justify-center text-secondary">
        <ImageOff aria-hidden="true" className="size-5" />
      </span>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      // Loads straight from Google so this app never downloads the picture itself.
      unoptimized
      // Google can refuse preview requests that reveal which site is asking.
      referrerPolicy="no-referrer"
      draggable={false}
      onError={() => setHasFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}

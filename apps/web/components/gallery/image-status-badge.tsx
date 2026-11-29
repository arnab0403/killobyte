import type { ImageStatus } from "./gallery-data";

type BadgeStatus = ImageStatus | "large";

const BADGE_TREATMENTS: Record<BadgeStatus, { label: string; tone: string }> = {
  compressed: { label: "Compressed", tone: "border-emerald-200 bg-emerald-50 text-emerald-900" },
  duplicate: { label: "Possible duplicate", tone: "border-amber-200 bg-amber-50 text-amber-950" },
  large: { label: "Large file", tone: "border-accent/20 bg-[#efedff] ui-accent-ink" },
};

// Distinguishes compression results, possible duplicates, and large files with readable badges.
export function ImageStatusBadge({
  status,
  className = "",
}: {
  status: BadgeStatus;
  className?: string;
}) {
  const { label, tone } = BADGE_TREATMENTS[status];

  return (
    <span
      className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold leading-tight ${tone} ${className}`}
    >
      {label}
    </span>
  );
}

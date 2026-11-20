import type { ImageStatus } from "./gallery-data";

const STATUS_LABELS: Record<ImageStatus, string> = {
  compressed: "Compressed",
  duplicate: "Possible duplicate",
};

// Small dark pill that labels an image as compressed or a possible duplicate.
export function ImageStatusBadge({
  status,
  className = "",
}: {
  status: ImageStatus;
  className?: string;
}) {
  return (
    <span
      className={`rounded-md border border-secondary bg-neutral/85 px-2 py-0.5 text-[11px] font-semibold text-white shadow-sm backdrop-blur-md ${className}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

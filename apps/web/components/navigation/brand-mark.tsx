// Reuses the workspace's geometric Killobyte mark at rail size.
export function BrandMark() {
  return (
    <span className="flex size-8 items-center justify-center rounded-md bg-surface-muted text-tertiary">
      <svg aria-hidden="true" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 3v18M3 12h18" strokeOpacity="0.4" />
        <circle cx="12" cy="12" r="4" strokeDasharray="2 2" />
      </svg>
    </span>
  );
}

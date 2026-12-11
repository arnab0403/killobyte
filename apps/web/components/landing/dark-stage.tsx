import { cn } from "@/lib/utils";

// Shared classes that keep every dark home-page section on the same palette as the hero.
export const DARK_STAGE_SECTION_CLASSES = "relative w-full overflow-clip border-t border-white/5 bg-[color-mix(in_srgb,var(--neutral)_88%,black)] px-6 py-16 md:px-[8%] md:py-28";
export const DARK_STAGE_HEADING_CLASSES = "text-primary-foreground";
export const DARK_STAGE_BODY_CLASSES = "text-(--border-strong)";
export const DARK_STAGE_EYEBROW_CLASSES = "text-white/50";
export const DARK_STAGE_ACCENT_INK_CLASSES = "text-[color-mix(in_srgb,var(--accent)_45%,white)]";
export const DARK_STAGE_ICON_BADGE_CLASSES = "flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/20";

// Each section places its glow somewhere different so the dark page feels varied rather than repeated.
const GLOW_POSITIONS = {
  topRight: "bg-[radial-gradient(ellipse_55%_65%_at_100%_0%,color-mix(in_srgb,var(--accent)_20%,transparent),transparent_70%)]",
  left: "bg-[radial-gradient(ellipse_45%_60%_at_0%_45%,color-mix(in_srgb,var(--accent)_16%,transparent),transparent_70%)]",
  bottomCenter: "bg-[radial-gradient(ellipse_60%_55%_at_50%_100%,color-mix(in_srgb,var(--accent)_22%,transparent),transparent_70%)]",
};

type DarkStageBackdropProps = {
  glow: keyof typeof GLOW_POSITIONS;
  showDotGrid?: boolean;
};

// Paints a section's accent glow and optional fading dot grid behind its content.
export function DarkStageBackdrop({ glow, showDotGrid = false }: DarkStageBackdropProps) {
  return (
    <>
      <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0", GLOW_POSITIONS[glow])} />
      {showDotGrid && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.06)_1px,transparent_1px)] bg-size-[24px_24px] mask-[radial-gradient(ellipse_at_center,black,transparent_75%)]" />
      )}
    </>
  );
}

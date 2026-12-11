import { cn } from "@/lib/utils";

// Shared classes that keep every dark home-page section on the same palette as the hero.
export const DARK_STAGE_SECTION_CLASSES = "relative w-full overflow-clip bg-[color-mix(in_srgb,var(--neutral)_88%,black)] px-6 py-16 md:px-[8%] md:py-28";
// Hairline used between two dark sections; the first section after the hero omits it so the hero flows straight in.
export const DARK_STAGE_DIVIDER_CLASSES = "border-t border-white/5";
// Fades the bottom of the hero into the dark-stage section colour so the hero and the next section meet without a seam.
export const DARK_STAGE_HERO_FADE_CLASSES = "bg-[linear-gradient(to_bottom,transparent_62%,color-mix(in_srgb,var(--neutral)_88%,black)_100%)]";
export const DARK_STAGE_HEADING_CLASSES = "text-primary-foreground";
export const DARK_STAGE_BODY_CLASSES = "text-(--border-strong)";
export const DARK_STAGE_EYEBROW_CLASSES = "text-white/50";
export const DARK_STAGE_ACCENT_INK_CLASSES = "text-[color-mix(in_srgb,var(--accent)_45%,white)]";
export const DARK_STAGE_ICON_BADGE_CLASSES = "flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/20";

// Each section places its glow somewhere different so the dark page feels varied rather than repeated.
const GLOW_POSITIONS = {
  right: "bg-[radial-gradient(ellipse_50%_70%_at_100%_70%,color-mix(in_srgb,var(--accent)_20%,transparent),transparent_70%)]",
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

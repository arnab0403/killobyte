import { Folder, ShieldCheck } from "lucide-react";
import "./hero-floating-tiles.css";

type FloatingTile = {
  kind: "format" | "folder" | "savings" | "privacy";
  label: string;
  detail?: string;
  // Position from the tablet breakpoint upward; every class carries the md: prefix.
  className: string;
  // Position below the tablet breakpoint; every class carries the max-md: prefix so it never clashes with className.
  mobilePosition?: string;
  rotation: string;
  tint: string;
  // "phoneAndDesktop" skips tablets, where the stacked hero leaves no room for wide cards.
  visibleFrom: "all" | "lg" | "phoneAndDesktop";
};

const VISIBILITY_CLASSES: Record<FloatingTile["visibleFrom"], string> = {
  all: "block",
  lg: "hidden lg:block",
  phoneAndDesktop: "block md:hidden lg:block",
};

// Format tiles show only the types Killobyte can compress (JPEG, PNG, WebP, TIFF), so the hero never promises unsupported formats.
const FLOATING_TILES: FloatingTile[] = [
  { kind: "format", label: ".webp", className: "md:top-[18%] md:right-[6%]", mobilePosition: "max-md:top-[15%] max-md:right-[8%]", rotation: "rotate-6", tint: "bg-[color-mix(in_srgb,var(--accent)_30%,white)] text-accent", visibleFrom: "all" },
  { kind: "format", label: ".jpeg", className: "md:top-[40%] md:right-[5%]", mobilePosition: "max-md:top-[48%] max-md:left-[6%]", rotation: "rotate-3", tint: "bg-[color-mix(in_srgb,var(--accent)_30%,white)] text-accent", visibleFrom: "all" },
  { kind: "format", label: ".tiff", className: "md:top-[31%] md:right-[18%]", mobilePosition: "max-md:top-[48%] max-md:right-[6%]", rotation: "-rotate-6", tint: "bg-[color-mix(in_srgb,var(--destructive)_25%,white)] text-destructive", visibleFrom: "all" },
  { kind: "folder", label: "Drive / Photos", className: "md:bottom-[7%] md:left-[30%]", rotation: "-rotate-3", tint: "", visibleFrom: "lg" },
  { kind: "privacy", label: "Your image stays yours", detail: "We never store your images.", className: "md:top-[14%] md:left-[50%]", mobilePosition: "max-md:top-[48.5%] max-md:left-1/2 max-md:-translate-x-1/2", rotation: "rotate-2", tint: "", visibleFrom: "phoneAndDesktop" },
  { kind: "savings", label: "Savings", className: "md:bottom-[7%] md:right-[-4%]", rotation: "rotate-6", tint: "", visibleFrom: "lg" },
];

// Shows a decorative format, folder, savings, or privacy example behind the hero copy.
function FloatingTileView({ tile }: { tile: FloatingTile }) {
  const visibility = VISIBILITY_CLASSES[tile.visibleFrom];

  return (
    <div className={`absolute ${visibility} ${tile.mobilePosition ?? ""} ${tile.className} ${tile.rotation}`}>
      <div className="hero-floating-tile">
        {tile.kind === "format" && (
          <div className={`flex size-12 items-center justify-center rounded-lg text-sm font-semibold shadow-lg md:size-28 md:rounded-xl md:text-3xl md:shadow-xl lg:size-32 ${tile.tint}`}>{tile.label}</div>
        )}
        {tile.kind === "folder" && (
          <div className="flex flex-col items-center gap-1">
            <Folder className="size-32 fill-accent text-accent" />
            <span className="rounded-xl bg-background px-4 py-1.5 text-base font-medium text-foreground">{tile.label}</span>
          </div>
        )}
        {tile.kind === "privacy" && (
          <div className="flex w-48 items-center gap-1.5 rounded-xl bg-background p-2.5 shadow-lg md:w-64 md:items-start md:gap-3 md:rounded-2xl md:p-4 md:shadow-xl">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--accent)_12%,white)] md:size-9 md:rounded-xl">
              <ShieldCheck className="size-3.5 ui-accent-ink md:size-5" />
            </span>
            <div className="flex flex-col md:gap-0.5">
              <span className="text-[11px] font-semibold leading-4 text-foreground md:text-sm">{tile.label}</span>
              <span className="text-[10px] leading-4 text-secondary md:text-xs md:leading-5">{tile.detail}</span>
            </div>
          </div>
        )}
        {tile.kind === "savings" && (
          <div className="w-56 rounded-2xl bg-background p-5 shadow-xl">
            <p className="text-sm text-secondary">Before 4.2 MB</p>
            <p className="mt-2 text-lg font-semibold text-foreground">After 680 KB</p>
            <span className="mt-4 block h-1.5 w-full rounded-full bg-accent" />
          </div>
        )}
      </div>
    </div>
  );
}

// Places the decorative tiles in a noninteractive layer: small format tiles and the privacy note on phones, the full set on larger screens.
export function HeroFloatingTiles() {
  return (
    <div aria-hidden="true" className="hero-floating-tiles pointer-events-none absolute inset-0 z-0 overflow-hidden">
      {FLOATING_TILES.map((tile) => <FloatingTileView key={tile.label} tile={tile} />)}
    </div>
  );
}

import { Folder, ShieldCheck } from "lucide-react";
import "./hero-floating-tiles.css";

type FloatingTile = {
  kind: "format" | "folder" | "savings" | "privacy";
  label: string;
  detail?: string;
  className: string;
  rotation: string;
  tint: string;
  visibleFrom: "md" | "lg";
};

// Format tiles show only the types Killobyte can compress (JPEG, PNG, WebP, TIFF), so the hero never promises unsupported formats.
const FLOATING_TILES: FloatingTile[] = [
  { kind: "format", label: ".webp", className: "top-[18%] right-[6%]", rotation: "rotate-6", tint: "bg-[color-mix(in_srgb,var(--accent)_30%,white)] text-accent", visibleFrom: "md" },
  { kind: "format", label: ".jpeg", className: "top-[40%] right-[5%]", rotation: "rotate-3", tint: "bg-[color-mix(in_srgb,var(--accent)_30%,white)] text-accent", visibleFrom: "md" },
  { kind: "format", label: ".tiff", className: "top-[31%] right-[18%]", rotation: "-rotate-6", tint: "bg-[color-mix(in_srgb,var(--destructive)_25%,white)] text-destructive", visibleFrom: "md" },
  { kind: "folder", label: "Drive / Photos", className: "bottom-[7%] left-[30%]", rotation: "-rotate-3", tint: "", visibleFrom: "lg" },
  { kind: "privacy", label: "Your image stays yours", detail: "We never store your images.", className: "top-[14%] left-[50%]", rotation: "rotate-2", tint: "", visibleFrom: "lg" },
  { kind: "savings", label: "Savings", className: "bottom-[7%] right-[-4%]", rotation: "rotate-6", tint: "", visibleFrom: "lg" },
];

// Shows a decorative format, folder, savings, or privacy example behind the hero copy.
function FloatingTileView({ tile }: { tile: FloatingTile }) {
  const visibility = tile.visibleFrom === "lg" ? "hidden lg:block" : "hidden md:block";

  return (
    <div className={`absolute ${visibility} ${tile.className} ${tile.rotation}`}>
      <div className="hero-floating-tile">
        {tile.kind === "format" && (
          <div className={`flex size-28 items-center justify-center rounded-xl text-3xl font-semibold shadow-xl lg:size-32 ${tile.tint}`}>{tile.label}</div>
        )}
        {tile.kind === "folder" && (
          <div className="flex flex-col items-center gap-1">
            <Folder className="size-32 fill-accent text-accent" />
            <span className="rounded-xl bg-background px-4 py-1.5 text-base font-medium text-foreground">{tile.label}</span>
          </div>
        )}
        {tile.kind === "privacy" && (
          <div className="flex w-64 items-start gap-3 rounded-2xl bg-background p-4 shadow-xl">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--accent)_12%,white)]">
              <ShieldCheck className="size-5 ui-accent-ink" />
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-foreground">{tile.label}</span>
              <span className="text-xs leading-5 text-secondary">{tile.detail}</span>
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

// Places all decorative tiles in a noninteractive layer on tablet and desktop.
export function HeroFloatingTiles() {
  return (
    <div aria-hidden="true" className="hero-floating-tiles pointer-events-none absolute inset-0 z-0 hidden overflow-hidden md:block">
      {FLOATING_TILES.map((tile) => <FloatingTileView key={tile.label} tile={tile} />)}
    </div>
  );
}

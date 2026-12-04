import { Folder } from "lucide-react";
import Image from "next/image";
import "./hero-floating-tiles.css";

type FloatingTile = {
  kind: "format" | "photo" | "folder" | "savings";
  label: string;
  className: string;
  rotation: string;
  tint: string;
  visibleFrom: "md" | "lg";
  imageSrc?: string;
};

// Photos: Brooke Balentine, https://unsplash.com/photos/a-vase-of-flowers-sits-on-a-windowsill-E1CiRfMpNdE
// Katie Mukhina, https://unsplash.com/photos/dramatic-sunset-over-a-rocky-mountain-landscape-XwTdNWEzoR8
const FLOATING_TILES: FloatingTile[] = [
  { kind: "photo", label: ".jpg", className: "top-[-7%] left-[39%] h-72 w-72", rotation: "-rotate-6", tint: "", visibleFrom: "lg", imageSrc: "/landing/hero-photo-interior.jpg" },
  { kind: "format", label: ".webp", className: "top-[18%] right-[6%]", rotation: "rotate-6", tint: "bg-[color-mix(in_srgb,var(--accent)_30%,white)] text-accent", visibleFrom: "md" },
  { kind: "format", label: ".tiff", className: "top-[31%] right-[18%]", rotation: "-rotate-6", tint: "bg-[color-mix(in_srgb,var(--destructive)_25%,white)] text-destructive", visibleFrom: "md" },
  { kind: "folder", label: "Drive / Photos", className: "bottom-[7%] left-[30%]", rotation: "-rotate-3", tint: "", visibleFrom: "lg" },
  { kind: "format", label: ".heic", className: "bottom-[12%] left-[49%]", rotation: "rotate-3", tint: "bg-[color-mix(in_srgb,var(--accent)_30%,white)] text-accent", visibleFrom: "md" },
  { kind: "photo", label: "−82%", className: "bottom-[-18%] right-[17%] h-80 w-[28rem]", rotation: "rotate-3", tint: "", visibleFrom: "lg", imageSrc: "/landing/hero-photo-landscape.jpg" },
  { kind: "savings", label: "Savings", className: "bottom-[7%] right-[-4%]", rotation: "rotate-6", tint: "", visibleFrom: "lg" },
];

// Shows a decorative format, photo, folder, or savings example behind the hero copy.
function FloatingTileView({ tile }: { tile: FloatingTile }) {
  const visibility = tile.visibleFrom === "lg" ? "hidden lg:block" : "hidden md:block";

  return (
    <div className={`absolute ${visibility} ${tile.className} ${tile.rotation}`}>
      <div className="hero-floating-tile">
        {tile.kind === "format" && (
          <div className={`flex size-28 items-center justify-center rounded-xl text-3xl font-semibold shadow-xl lg:size-32 ${tile.tint}`}>{tile.label}</div>
        )}
        {tile.kind === "photo" && tile.imageSrc && (
          <div className="relative size-full overflow-hidden rounded-2xl shadow-2xl">
            <Image src={tile.imageSrc} alt="" fill sizes={tile.label === ".jpg" ? "288px" : "448px"} className="object-cover" />
            <span className={`absolute rounded-full bg-neutral/80 px-3 py-1 text-sm text-primary-foreground ${tile.label === ".jpg" ? "bottom-3 left-3" : "right-3 top-3"}`}>{tile.label}</span>
          </div>
        )}
        {tile.kind === "folder" && (
          <div className="flex flex-col items-center gap-1">
            <Folder className="size-32 fill-accent text-accent" />
            <span className="rounded-xl bg-background px-4 py-1.5 text-base font-medium text-foreground">{tile.label}</span>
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

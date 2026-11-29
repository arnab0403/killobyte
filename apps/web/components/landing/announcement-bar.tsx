import { LANDING_GUTTER_CLASSES } from "./landing-layout";

// Slim status strip under the header that advertises the WASM core and trust signals.
export function AnnouncementBar() {
  return (
    <div className={`flex min-h-8 w-full items-center justify-between gap-4 border-b border-accent/15 bg-accent/5 py-1.5 ${LANDING_GUTTER_CLASSES}`}>
      <div className="mx-auto flex items-center gap-2 md:mx-0">
        <span className="size-1.5 shrink-0 rounded-full bg-accent" />
        <span className="font-mono text-[11px] text-secondary">
          Killobyte WASM Core v2.4 initialized: Native AVIF, WebP, &amp; MozJPEG
          enabled
        </span>
      </div>
      <div className="hidden items-center gap-3 font-mono text-[11px] text-secondary md:flex">
        <span>Zero Ingestion Architecture</span>
        <span>•</span>
        <span>Google Drive API v3</span>
        <span>•</span>
        <span className="text-foreground">Client Verified</span>
      </div>
    </div>
  );
}

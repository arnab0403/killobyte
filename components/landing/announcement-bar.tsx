// Slim status strip under the header that advertises the WASM core and trust signals.
export function AnnouncementBar() {
  return (
    <div className="flex w-full items-center justify-between h-8 border-b bg-surface px-6 md:px-[20%]">
      <div className="mx-auto flex items-center gap-2 md:mx-0">
        <span className="size-1.5 animate-pulse rounded-full bg-primary" />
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

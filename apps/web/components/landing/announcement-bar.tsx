import { LANDING_GUTTER_CLASSES } from "./landing-layout";

// Summarizes the current Drive workflow without simulated performance claims.
export function AnnouncementBar() {
  return (
    <div className={`flex min-h-8 w-full items-center justify-between gap-4 border-b border-accent/15 bg-accent/5 py-1.5 ${LANDING_GUTTER_CLASSES}`}>
      <div className="mx-auto flex items-center gap-2 md:mx-0">
        <span className="size-1.5 shrink-0 rounded-full bg-accent" />
        <span className="font-mono text-[11px] text-secondary">Google Drive image optimization · Originals unchanged</span>
      </div>
      <span className="hidden font-mono text-[11px] text-secondary md:block">Sign in · Connect Drive · Choose images</span>
    </div>
  );
}

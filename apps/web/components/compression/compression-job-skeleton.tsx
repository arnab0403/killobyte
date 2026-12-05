import Link from "next/link";
import { Shimmer } from "@/components/ui/shimmer";

// Reuses the same loading layout while the job URL and its first status resolve.
export function CompressionJobSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Compression progress</h1>
        <Link href="/activity" className="text-sm font-semibold ui-accent-ink">View activity</Link>
      </header>
      <p role="status" className="sr-only">Loading compression progress…</p>
      <div aria-hidden="true" className="flex flex-col gap-5">
        <div className="flex flex-col gap-3 rounded-2xl border bg-background p-5 shadow-sm">
          <Shimmer className="h-5 w-56 max-w-full" />
          <Shimmer className="h-2 w-full" />
          <Shimmer className="h-4 w-36 max-w-full" />
        </div>
        <div className="rounded-2xl border bg-background p-5 shadow-sm">
          <Shimmer className="h-5 w-36 max-w-full" />
          <div className="mt-3">
            {["first", "second", "third"].map(
              // Previews the spacing of the first few image rows while their names load.
              (row) => (
                <div key={row} className="flex flex-wrap items-center gap-2 border-t py-3">
                  <div className="flex w-full flex-col gap-2 md:w-auto md:flex-1">
                    <Shimmer className="h-4 w-40 max-w-full" />
                    <Shimmer className="h-3 w-28 max-w-full" />
                  </div>
                  <Shimmer className="h-6 w-16" />
                </div>
              ),
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

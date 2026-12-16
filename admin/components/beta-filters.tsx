import Link from "next/link";
import { formatCount } from "@/lib/format";
import { betaFilterOptions, type BetaFilter, type BetaFilterCounts } from "@/modules/beta-requests/beta-requests.types";

// Switches between people waiting, people with access, and unverified requests.
export function BetaFilters({ current, counts }: { current: BetaFilter; counts: BetaFilterCounts }) {
  return (
    <nav aria-label="Request status" className="flex flex-wrap gap-2">
      {(Object.keys(betaFilterOptions) as BetaFilter[]).map((filter) => (
        <Link
          key={filter}
          href={{ pathname: "/beta-requests", query: { status: filter } }}
          aria-current={filter === current ? "page" : undefined}
          className={`rounded-lg border px-3 py-2 text-sm font-semibold ${filter === current ? "bg-surface text-foreground" : "text-secondary hover:text-foreground"}`}
        >
          {betaFilterOptions[filter]} ({formatCount(counts[filter])})
        </Link>
      ))}
    </nav>
  );
}

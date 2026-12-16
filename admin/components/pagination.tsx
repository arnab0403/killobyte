import Link from "next/link";
import { formatCount } from "@/lib/format";
import { pageSize } from "@/lib/page-request";

type PaginationProps = { pathname: "/users" | "/guests" | "/beta-requests"; page: number; total: number; query?: Record<string, string> };

// Moves between result pages while keeping the current search and sorting.
export function Pagination({ pathname, page, total, query = {} }: PaginationProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  // Builds the address of another page of the same results.
  const linkTo = (target: number) => ({ pathname, query: { ...query, page: target } });
  return (
    <nav aria-label="Result pages" className="flex flex-wrap items-center justify-between gap-3 text-sm text-secondary">
      <span>Page {formatCount(page)} of {formatCount(pageCount)} · {formatCount(total)} in total</span>
      <span className="flex gap-2">
        {page > 1 && <Link href={linkTo(Math.min(page - 1, pageCount))} className="ui-action-secondary">Previous</Link>}
        {page < pageCount && <Link href={linkTo(page + 1)} className="ui-action-secondary">Next</Link>}
      </span>
    </nav>
  );
}

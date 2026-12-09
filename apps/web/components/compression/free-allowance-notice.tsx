import Link from "next/link";
import type { FreeAllowance } from "@/lib/api/free-usage";

// Shows the local-upload IP limit and a plan link when a free visitor has used it.
export function FreeAllowanceNotice({ allowance }: { allowance: FreeAllowance | null }) {
  if (!allowance || allowance.plan === "premium") return null;

  return (
    <p role="status" className="text-sm text-secondary">
      {allowance.used} of {allowance.limit} free local image compressions used on this IP address.
      {allowance.remaining === 0 && <> Free local compression is finished. <Link href="/payments" className="font-semibold ui-accent-ink">View premium plans</Link></>}
    </p>
  );
}

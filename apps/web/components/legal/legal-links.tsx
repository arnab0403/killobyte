import Link from "next/link";
import { cn } from "@/lib/utils";

const LEGAL_PAGES = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
];

type LegalLinksProps = {
  className?: string;
  linkClassName?: string;
};

// Lists the public legal pages wherever Google reviewers and visitors expect to find them.
export function LegalLinks({ className, linkClassName }: LegalLinksProps) {
  return (
    <nav aria-label="Legal" className={cn("flex flex-wrap gap-5 text-sm", className)}>
      {LEGAL_PAGES.map((page) => (
        <Link
          key={page.href}
          href={page.href}
          className={cn(
            "rounded-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none",
            linkClassName,
          )}
        >
          {page.label}
        </Link>
      ))}
    </nav>
  );
}

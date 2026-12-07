import Link from "next/link";
import { BrandLogo } from "@/components/landing/site-header";
import { IconRail } from "@/components/navigation/icon-rail";
import { RailSignInLink } from "@/components/navigation/icon-rail-nav";
import { LEGAL_DETAILS } from "./legal-details";
import { LegalLinks } from "./legal-links";

type LegalPageLayoutProps = {
  eyebrow: string;
  title: string;
  summary: string;
  children: React.ReactNode;
};

// Frames a public legal document with the same header and rail as other public pages.
export function LegalPageLayout({ eyebrow, title, summary, children }: LegalPageLayoutProps) {
  return (
    <>
      <IconRail footer={<RailSignInLink />} />
      <div className="min-h-svh bg-background md:pl-20">
        <header className="border-b border-border bg-background">
          <div className="mx-auto flex h-20 max-w-3xl items-center justify-between gap-4 px-6 md:px-8">
            <BrandLogo />
            <Link href="/" className="rounded-lg text-sm font-medium text-secondary transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none">Back to home</Link>
          </div>
        </header>
        <main className="mx-auto w-full max-w-3xl px-6 py-10 md:px-8 md:py-14">
          <p className="text-sm font-semibold text-accent">{eyebrow}</p>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-foreground md:text-5xl">{title}</h1>
          <p className="mt-4 text-base leading-7 text-secondary">{summary}</p>
          <p className="mt-2 text-sm text-muted-foreground">Effective {LEGAL_DETAILS.effectiveDate}</p>
          <div className="mt-10 flex flex-col gap-8">{children}</div>
        </main>
        <footer className="border-t border-border bg-surface">
          <div className="mx-auto flex max-w-3xl flex-col gap-4 px-6 py-8 sm:flex-row sm:items-center sm:justify-between md:px-8">
            <BrandLogo size="sm" />
            <LegalLinks linkClassName="text-secondary hover:text-foreground" />
          </div>
        </footer>
      </div>
    </>
  );
}

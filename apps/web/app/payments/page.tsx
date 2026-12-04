import type { Metadata } from "next";
import Link from "next/link";
import { BrandLogo } from "@/components/landing/site-header";
import { IconRail } from "@/components/navigation/icon-rail";
import { RailSignInLink } from "@/components/navigation/icon-rail-nav";
import { PaymentPlanCard } from "@/components/payments/payment-plan-card";
import { PAYMENT_PLANS } from "@/components/payments/payment-plans";

export const metadata: Metadata = {
  title: "Payments — Killobyte",
  description: "Compare Killobyte's weekly and monthly image plans.",
};

// Shows the available plan details on a light public page.
export default function PaymentsPage() {
  return (
    <>
      <IconRail footer={<RailSignInLink />} />
      <div className="min-h-svh bg-background md:pl-22">
        <header className="border-b border-border bg-background">
          <div className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-4 px-6 md:px-8">
            <BrandLogo />
            <Link href="/" className="rounded-lg text-sm font-medium text-secondary transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none">Back to home</Link>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl px-6 py-14 md:px-8 md:py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-accent">Payments</p>
            <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-foreground md:text-5xl">Choose your plan</h1>
            <p className="mt-4 text-base leading-7 text-secondary">Compare the validity and image allowances for each option.</p>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {PAYMENT_PLANS.map((plan) => <PaymentPlanCard key={plan.price} plan={plan} />)}
          </div>
          <p className="mt-8 text-sm text-secondary">Checkout is not available yet. These are plan details only.</p>
        </main>
      </div>
    </>
  );
}

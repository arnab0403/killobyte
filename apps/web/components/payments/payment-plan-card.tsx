import type { PaymentPlan } from "./payment-plans";

// Presents one plan's price, validity, and file allowances for comparison.
export function PaymentPlanCard({ plan }: { plan: PaymentPlan }) {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-border bg-background p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-foreground">{plan.name}</h2>
      <p className="mt-5 text-4xl font-extrabold tracking-tight text-foreground">{plan.price}</p>
      <dl className="mt-6 space-y-4 border-t border-border pt-5 text-sm">
        <div className="flex items-start justify-between gap-4">
          <dt className="text-secondary">Validity</dt>
          <dd className="text-right font-semibold text-foreground">{plan.validity}</dd>
        </div>
        <div className="flex items-start justify-between gap-4">
          <dt className="text-secondary">Total allowance</dt>
          <dd className="text-right font-semibold text-foreground">{plan.totalFiles}</dd>
        </div>
        {plan.dailyLimit && (
          <div className="flex items-start justify-between gap-4">
            <dt className="text-secondary">Daily limit</dt>
            <dd className="text-right font-semibold text-foreground">{plan.dailyLimit}</dd>
          </div>
        )}
      </dl>
    </article>
  );
}

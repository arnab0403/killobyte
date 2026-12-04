import { Check } from "lucide-react";
import type { PaymentPlan } from "./payment-plans";

type PaymentPlanCardProps = {
  plan: PaymentPlan;
  isSelected: boolean;
  onSelect: (planId: string) => void;
};

// Presents a plan's total quota, validity, features, and intended audience.
export function PaymentPlanCard({ plan, isSelected, onSelect }: PaymentPlanCardProps) {
  const outerStyles = plan.isRecommended
    ? "bg-accent"
    : "border border-border bg-background";
  const quota = `${plan.optimizationQuotaGb} GB`;
  const validity = `${plan.validityDays} days`;
  const monthlyLabel = plan.validityDays === 30 ? " (1 month)" : "";
  const features = [
    `${quota} total optimization quota`,
    `${validity} validity`,
    "Google Drive integration",
    "Bulk image optimization",
    `${plan.processing} processing`,
    `${plan.support} support`,
  ];

  // Marks a plan for comparison without starting a checkout.
  function handleSelect() {
    onSelect(plan.id);
  }

  return (
    <article className={`flex min-w-0 flex-col rounded-2xl p-1 lg:row-span-3 lg:grid lg:grid-rows-subgrid lg:gap-0 ${outerStyles}`}>
      {plan.isRecommended && (
        <span className="flex h-7 items-center justify-center text-xs font-semibold text-accent-foreground">
          Most Popular
        </span>
      )}
      <div className="flex flex-1 flex-col rounded-xl bg-background p-5 sm:p-6 lg:row-span-2 lg:row-start-2 lg:grid lg:grid-rows-subgrid">
        <div className="flex flex-col">
          <div>
            <h2 className="text-xl font-bold text-foreground">{plan.name}</h2>
            <p className="mt-2 max-w-64 text-sm leading-6 text-secondary">{plan.description}</p>
          </div>

          <div className="mt-auto pt-10">
            <p className="text-4xl font-extrabold tracking-tight text-foreground">₹{plan.priceInr}</p>
            <p className="mt-1 text-sm font-semibold text-foreground">{quota} optimization quota</p>
            <p className="mt-1 text-xs text-secondary">Valid for {validity}{monthlyLabel}</p>
          </div>

          <button
            type="button"
            onClick={handleSelect}
            aria-pressed={isSelected}
            className={`mt-7 flex min-h-12 w-full items-center justify-center rounded-xl border px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none ${isSelected || plan.isRecommended ? "border-accent bg-accent text-accent-foreground hover:bg-[color-mix(in_srgb,var(--accent)_80%,var(--primary))]" : "border-accent bg-background text-accent hover:bg-[color-mix(in_srgb,var(--accent)_8%,var(--background))]"}`}
          >
            {isSelected ? "Selected" : "Select plan"}
          </button>
        </div>

        <div className="mt-7 border-t border-border pt-6">
          <p className="text-sm font-semibold text-foreground">Included in this plan</p>
          <ul className="mt-4 space-y-3 text-sm leading-6 text-foreground">
            {features.map(
              // Gives each included feature the same check-mark treatment.
              (feature) => (
                <li key={feature} className="flex items-start gap-2">
                  <Check aria-hidden="true" className="mt-1 size-4 shrink-0 text-accent" />
                  <span>{feature}</span>
                </li>
              ),
            )}
          </ul>
          <div className="mt-6">
            <p className="text-sm font-semibold text-foreground">Best for</p>
            <p className="mt-2 text-sm leading-6 text-secondary">{plan.bestFor}</p>
          </div>
        </div>
      </div>
    </article>
  );
}

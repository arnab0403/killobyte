import { Check } from "lucide-react";
import type { PaymentPlan } from "./payment-plans";

type PaymentPlanCardProps = {
  plan: PaymentPlan;
  isSelected: boolean;
  onSelect: (planId: string) => void;
};

// Presents one plan as a tall comparison card with a local selection action.
export function PaymentPlanCard({ plan, isSelected, onSelect }: PaymentPlanCardProps) {
  const outerStyles = plan.emphasis === "accent"
    ? "bg-accent p-1"
    : plan.emphasis === "pearl"
      ? "bg-[color-mix(in_srgb,var(--accent)_9%,var(--background))] p-1"
      : "border border-border bg-background p-1";

  // Marks a plan for comparison without starting a checkout.
  function handleSelect() {
    onSelect(plan.id);
  }

  return (
    <article className={`flex min-h-[37rem] flex-col rounded-2xl lg:min-h-[40rem] ${outerStyles}`}>
      {plan.badge && (
        <span className={`flex h-7 items-center justify-center text-xs font-semibold ${plan.emphasis === "accent" ? "text-accent-foreground" : "text-accent"}`}>
          {plan.badge}
        </span>
      )}
      <div className="flex flex-1 flex-col rounded-xl bg-background p-5 sm:p-6">
        <div>
          <h2 className="text-xl font-bold text-foreground">{plan.name}</h2>
          <p className="mt-2 max-w-64 text-sm leading-6 text-secondary">{plan.description}</p>
        </div>

        <div className="mt-auto pt-10">
          <p className="text-4xl font-extrabold tracking-tight text-foreground">{plan.price}</p>
          <p className="mt-1 text-xs text-secondary">Valid for {plan.validity}</p>
        </div>

        <button
          type="button"
          onClick={handleSelect}
          aria-pressed={isSelected}
          className={`mt-7 flex min-h-12 w-full items-center justify-center rounded-xl border px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none ${isSelected || plan.emphasis === "accent" ? "border-accent bg-accent text-accent-foreground hover:bg-[color-mix(in_srgb,var(--accent)_80%,var(--primary))]" : "border-accent bg-background text-accent hover:bg-[color-mix(in_srgb,var(--accent)_8%,var(--background))]"}`}
        >
          {isSelected ? "Selected" : "Select plan"}
        </button>

        <div className="mt-7 border-t border-border pt-6">
          <p className="text-sm font-semibold text-foreground">Included in this plan</p>
          <ul className="mt-4 space-y-3 text-sm leading-6 text-foreground">
            <li className="flex items-start gap-2"><Check aria-hidden="true" className="mt-1 size-4 shrink-0 text-accent" /><span>{plan.totalFiles} total</span></li>
            <li className="flex items-start gap-2"><Check aria-hidden="true" className="mt-1 size-4 shrink-0 text-accent" /><span>{plan.validity} validity</span></li>
            {plan.dailyLimit && <li className="flex items-start gap-2"><Check aria-hidden="true" className="mt-1 size-4 shrink-0 text-accent" /><span>{plan.dailyLimit}</span></li>}
          </ul>
        </div>
      </div>
    </article>
  );
}

"use client";

import { useState } from "react";
import { PaymentPlanCard } from "./payment-plan-card";
import { PAYMENT_PLANS } from "./payment-plans";

// Lets visitors compare plans and select one locally without starting payment.
export function PaymentPlanGrid() {
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const selectedPlan = PAYMENT_PLANS.find((plan) => plan.id === selectedPlanId);

  return (
    <>
      <div className="mt-10 grid gap-4 lg:grid-cols-3">
        {PAYMENT_PLANS.map((plan) => (
          <PaymentPlanCard
            key={plan.id}
            plan={plan}
            isSelected={selectedPlanId === plan.id}
            onSelect={setSelectedPlanId}
          />
        ))}
      </div>
      <p aria-live="polite" className="mt-7 text-sm text-secondary">
        {selectedPlan ? `${selectedPlan.name} selected for comparison. ` : ""}
        Checkout is not available yet; selecting a plan does not charge you.
      </p>
    </>
  );
}

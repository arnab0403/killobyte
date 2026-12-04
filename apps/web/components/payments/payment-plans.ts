export type PaymentPlan = {
  id: string;
  name: string;
  description: string;
  priceInr: number;
  optimizationQuotaGb: number;
  validityDays: number;
  processing: "Standard" | "Priority";
  support: "Basic" | "Priority";
  bestFor: string;
  isRecommended?: boolean;
};

export const PAYMENT_PLANS: PaymentPlan[] = [
  {
    id: "starter",
    name: "Starter",
    description: "For occasional image optimization and small projects.",
    priceInr: 49,
    optimizationQuotaGb: 20,
    validityDays: 7,
    processing: "Standard",
    support: "Basic",
    bestFor: "Occasional users who want to optimize smaller image collections.",
  },
  {
    id: "basic",
    name: "Basic",
    description: "More room for regular image optimization throughout the month.",
    priceInr: 129,
    optimizationQuotaGb: 125,
    validityDays: 30,
    processing: "Standard",
    support: "Basic",
    bestFor: "Regular users who frequently optimize images from Google Drive.",
  },
  {
    id: "pro",
    name: "Pro",
    description: "Designed for power users who frequently optimize large image collections.",
    priceInr: 199,
    optimizationQuotaGb: 300,
    validityDays: 30,
    processing: "Priority",
    support: "Priority",
    bestFor: "Freelancers, photographers and designers handling large image collections.",
    isRecommended: true,
  },
];

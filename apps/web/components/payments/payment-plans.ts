export type PaymentPlan = {
  id: string;
  name: string;
  description: string;
  price: string;
  validity: string;
  totalFiles: string;
  dailyLimit?: string;
  emphasis: "none" | "accent" | "pearl";
  badge?: string;
};

export const PAYMENT_PLANS: PaymentPlan[] = [
  {
    id: "weekly",
    name: "Weekly",
    description: "For occasional image batches and short projects.",
    price: "₹99",
    validity: "1 week",
    totalFiles: "1,000 files",
    emphasis: "none",
  },
  {
    id: "monthly",
    name: "Monthly",
    description: "More room for regular image work throughout the month.",
    price: "₹299",
    validity: "1 month",
    totalFiles: "10,000 files",
    dailyLimit: "2,000 files per day",
    emphasis: "accent",
    badge: "Monthly plan",
  },
  {
    id: "unlimited",
    name: "Monthly Unlimited",
    description: "Unlimited total files for high-volume work, with a daily cap.",
    price: "₹699",
    validity: "1 month",
    totalFiles: "Unlimited files",
    dailyLimit: "5,000 files per day",
    emphasis: "pearl",
    badge: "High-volume plan",
  },
];

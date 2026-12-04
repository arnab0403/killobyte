export type PaymentPlan = {
  name: string;
  price: string;
  validity: string;
  totalFiles: string;
  dailyLimit?: string;
};

export const PAYMENT_PLANS: PaymentPlan[] = [
  { name: "Weekly", price: "₹99", validity: "1 week", totalFiles: "1,000 files" },
  { name: "Monthly", price: "₹299", validity: "1 month", totalFiles: "10,000 files", dailyLimit: "2,000 files per day" },
  { name: "Monthly Unlimited", price: "₹699", validity: "1 month", totalFiles: "Unlimited files", dailyLimit: "5,000 files per day" },
];

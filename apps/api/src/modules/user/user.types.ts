// A Google-verified account and its cumulative optimization totals.
export type UserRecord = {
  _id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  plan?: "free" | "premium";
  createdAt: Date;
  lastLoginAt: Date;
  imagesOptimized: number;
  totalBytesSaved: number;
};

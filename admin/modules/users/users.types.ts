export const userSortOptions = {
  saved: "Most space saved",
  images: "Most images",
  original: "Largest originals",
  newest: "Newest accounts",
  lastLogin: "Latest sign-in",
} as const;

export type UserSort = keyof typeof userSortOptions;
export type UserListRequest = { search: string; sort: UserSort; page: number };

// One account with everything it has compressed, from Google Drive and from its devices.
export type UserUsage = {
  id: string;
  name: string;
  email: string;
  plan: "free" | "premium";
  lastIp: string | null;
  createdAt: Date;
  lastLoginAt: Date;
  driveImages: number;
  deviceImages: number;
  images: number;
  originalBytes: number;
  optimizedBytes: number;
  bytesSaved: number;
};

export type UserUsagePage = { users: UserUsage[]; total: number };

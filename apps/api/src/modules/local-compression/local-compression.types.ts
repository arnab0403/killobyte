// Who uploaded an image: a signed-in account, or only an IP address when there is no account.
export type UploadOwner = { userId: string; ip: null } | { userId: null; ip: string };

// One owner's device-upload totals for one India calendar day.
export type UploadUsageRecord = UploadOwner & {
  day: string;
  images: number;
  originalBytes: number;
  optimizedBytes: number;
  createdAt: Date;
  updatedAt: Date;
  // Set only on records without an account, so MongoDB deletes them after the retention period.
  expiresAt?: Date;
};

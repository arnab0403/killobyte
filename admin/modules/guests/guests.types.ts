// What one IP address compressed without signing in, over the days that are still kept.
export type GuestUsage = {
  ip: string;
  images: number;
  originalBytes: number;
  optimizedBytes: number;
  bytesSaved: number;
  lastUsedAt: Date;
};

export type GuestTotals = { guests: number; images: number; bytesSaved: number };

import { DataTable, type TableColumn } from "./data-table";
import { formatCount, formatDate, formatSavedShare } from "@/lib/format";
import { formatBytes } from "@/lib/format-bytes";
import type { GuestUsage } from "@/modules/guests/guests.types";

const columns: TableColumn<GuestUsage>[] = [
  { label: "IP address", render: ({ ip }) => <span className="font-mono text-xs">{ip}</span> },
  { label: "Images", isNumeric: true, render: ({ images }) => formatCount(images) },
  { label: "Original size", isNumeric: true, render: ({ originalBytes }) => formatBytes(originalBytes) },
  { label: "Compressed size", isNumeric: true, render: ({ optimizedBytes }) => formatBytes(optimizedBytes) },
  { label: "Saved", isNumeric: true, render: ({ bytesSaved, originalBytes }) => <><strong>{formatBytes(bytesSaved)}</strong> <span className="text-secondary">{formatSavedShare(originalBytes, bytesSaved)}</span></> },
  { label: "Last used", render: ({ lastUsedAt }) => formatDate(lastUsedAt) },
];

// Lists IP addresses that compressed images without signing in.
export function GuestTable({ guests }: { guests: GuestUsage[] }) {
  return <DataTable caption="Compression without an account" columns={columns} rows={guests} readKey={(guest) => guest.ip} emptyMessage="Nothing recorded yet." />;
}

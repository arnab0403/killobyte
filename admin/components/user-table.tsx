import { DataTable, type TableColumn } from "./data-table";
import { formatCount, formatDate, formatSavedShare } from "@/lib/format";
import { formatBytes } from "@/lib/format-bytes";
import type { UserUsage } from "@/modules/users/users.types";

const columns: TableColumn<UserUsage>[] = [
  { label: "User", render: ({ name, email }) => <><span className="font-semibold">{name}</span><br /><span className="text-secondary">{email}</span></> },
  { label: "Latest IP", render: ({ lastIp }) => lastIp ? <span className="font-mono text-xs">{lastIp}</span> : <span className="text-secondary">Not recorded yet</span> },
  { label: "Plan", render: ({ plan }) => plan === "premium" ? "Premium" : "Free" },
  { label: "Drive images", isNumeric: true, render: ({ driveImages }) => formatCount(driveImages) },
  { label: "Device images", isNumeric: true, render: ({ deviceImages }) => formatCount(deviceImages) },
  { label: "Original size", isNumeric: true, render: ({ originalBytes }) => formatBytes(originalBytes) },
  { label: "Compressed size", isNumeric: true, render: ({ optimizedBytes }) => formatBytes(optimizedBytes) },
  { label: "Saved", isNumeric: true, render: ({ bytesSaved, originalBytes }) => <><strong>{formatBytes(bytesSaved)}</strong> <span className="text-secondary">{formatSavedShare(originalBytes, bytesSaved)}</span></> },
  { label: "Joined", render: ({ createdAt }) => formatDate(createdAt) },
  { label: "Last sign-in", render: ({ lastLoginAt }) => formatDate(lastLoginAt) },
];

// Lists accounts with their IP address and how much each has compressed.
export function UserTable({ users }: { users: UserUsage[] }) {
  return <DataTable caption="Users and their compression" columns={columns} rows={users} readKey={(user) => user.id} emptyMessage="No users match." />;
}

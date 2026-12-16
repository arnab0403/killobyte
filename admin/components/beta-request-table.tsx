import { DataTable, type TableColumn } from "./data-table";
import { GiveAccessForm } from "./give-access-form";
import { formatDate } from "@/lib/format";
import type { BetaFilter, BetaRequest } from "@/modules/beta-requests/beta-requests.types";

// Links to the GitHub profile an admin needs when inviting a contributor.
function GitHubProfile({ username }: { username: string | null }) {
  if (!username) return <span className="text-secondary">Not provided</span>;
  return <a href={`https://github.com/${encodeURIComponent(username)}`} target="_blank" rel="noreferrer" className="font-semibold ui-accent-ink">{username}</a>;
}

const detailColumns: TableColumn<BetaRequest>[] = [
  { label: "Person", render: ({ fullName, email }) => <><span className="font-semibold">{fullName}</span><br /><span className="text-secondary">{email}</span></> },
  { label: "Joining as", render: ({ wantsToContribute }) => wantsToContribute ? "Beta user and contributor" : "Beta user" },
  { label: "GitHub", render: ({ githubUsername }) => <GitHubProfile username={githubUsername} /> },
  { label: "Requested", render: ({ requestedAt }) => formatDate(requestedAt) },
];

// Only verified people who are still waiting get a button; the other lists show where they stand.
const statusColumns: Record<BetaFilter, TableColumn<BetaRequest>> = {
  waiting: { label: "Access", render: ({ id, fullName }) => <GiveAccessForm betaRequestId={id} fullName={fullName} /> },
  granted: { label: "Access given", render: ({ accessGrantedAt }) => accessGrantedAt ? formatDate(accessGrantedAt) : "—" },
  unverified: { label: "Access", render: () => <span className="text-secondary">Waiting for their email code</span> },
};

// Lists beta requests with the action or status that fits the chosen list.
export function BetaRequestTable({ requests, filter }: { requests: BetaRequest[]; filter: BetaFilter }) {
  const columns = [...detailColumns, statusColumns[filter]];
  return <DataTable caption="Beta requests" columns={columns} rows={requests} readKey={(request) => request.id} emptyMessage="No requests here." />;
}

import type { PickerSession } from "@/lib/api/drive-picker";

const driveReadOnlyScope = "https://www.googleapis.com/auth/drive.readonly";
const googleScopePrefix = "https://www.googleapis.com/auth/";

// Measurements from the most recent Picker visit, recorded for the selection test.
export type LastPickStats = {
  pickedCount: number;
  seconds: number;
};

type TrialDiagnosticsProps = {
  session: PickerSession | null;
  lastPick: LastPickStats | null;
  allowFolderSelection: boolean;
  onFolderSelectionChange: (allowed: boolean) => void;
  onReconnectFileOnly: () => void;
};

// Shortens Google's scope URLs to names such as "drive.file" for easier reading.
function shortScopeName(scope: string) {
  return scope.startsWith(googleScopePrefix) ? scope.slice(googleScopePrefix.length) : scope;
}

// Tells the tester whether this account's permissions make the trial meaningful.
function ScopeVerdict({ session }: { session: PickerSession | null }) {
  if (!session) return <p className="text-secondary">Open the Picker once to load this account’s Drive permissions.</p>;
  if (session.grantedScopes.includes(driveReadOnlyScope)) {
    return (
      <p className="text-destructive">
        This account still has drive.readonly, so results here prove nothing. Remove Killobyte at
        myaccount.google.com/permissions, then reconnect with per-file access.
      </p>
    );
  }
  return <p className="text-emerald-800">Per-file access only. This account is valid for the trial.</p>;
}

// Shows the account's Drive permissions, Picker measurements, and test switches for the trial.
export function TrialDiagnostics({
  session,
  lastPick,
  allowFolderSelection,
  onFolderSelectionChange,
  onReconnectFileOnly,
}: TrialDiagnosticsProps) {
  return (
    <details className="rounded-xl border bg-surface p-4 text-sm">
      <summary className="cursor-pointer font-semibold text-foreground">Trial diagnostics</summary>
      <div className="mt-3 flex flex-col gap-3">
        <ScopeVerdict session={session} />
        {session && (
          <p className="text-secondary">
            Granted: {session.grantedScopes.map(shortScopeName).join(", ") || "none recorded"}
          </p>
        )}
        {lastPick && (
          <p className="text-secondary">
            Last pick: {lastPick.pickedCount} {lastPick.pickedCount === 1 ? "file" : "files"} in {lastPick.seconds.toFixed(1)} s
          </p>
        )}
        <label className="flex items-center gap-2 text-foreground">
          <input
            type="checkbox"
            checked={allowFolderSelection}
            onChange={(event) => onFolderSelectionChange(event.target.checked)}
            className="size-4 accent-[var(--accent)]"
          />
          Allow picking folders (test only)
        </label>
        <button
          type="button"
          onClick={onReconnectFileOnly}
          className="self-start text-sm font-semibold ui-accent-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Reconnect Drive with per-file access
        </button>
      </div>
    </details>
  );
}

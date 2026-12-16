"use client";

// Explains that a report could not be loaded, usually because the database is unreachable.
export default function ReportError({ retry }: { error: Error; retry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-2xl border p-6">
      <h1 className="text-xl">This report could not be loaded</h1>
      <p className="text-sm">Check that the database is reachable, then try again.</p>
      <button type="button" onClick={retry} className="ui-action-secondary">Try again</button>
    </div>
  );
}

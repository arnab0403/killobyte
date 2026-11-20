"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Download, FolderArchive } from "lucide-react";
import { buildAuditCsv, completedJob, processedFiles } from "./activity-data";

const EXPORT_CONFIRMATION_MS = 2500;
const AUDIT_FILE_NAME = `batch${completedJob.batchNumber}.csv`;

// Downloads the audit report as a CSV file in the browser.
function downloadAuditCsv() {
  const csvBlob = new Blob([buildAuditCsv(processedFiles)], { type: "text/csv" });
  const downloadUrl = URL.createObjectURL(csvBlob);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = AUDIT_FILE_NAME;
  link.click();
  URL.revokeObjectURL(downloadUrl);
}

// Export, download, and gallery buttons shown beside the job summary.
export function JobHeaderActions() {
  const [hasExported, setHasExported] = useState(false);
  const confirmationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Clears the pending confirmation timer when the page is left.
  useEffect(() => {
    return () => {
      if (confirmationTimer.current) clearTimeout(confirmationTimer.current);
    };
  }, []);

  // Downloads the CSV and briefly shows a confirmation on the button.
  function handleExportClick() {
    downloadAuditCsv();
    setHasExported(true);
    if (confirmationTimer.current) clearTimeout(confirmationTimer.current);
    confirmationTimer.current = setTimeout(
      () => setHasExported(false),
      EXPORT_CONFIRMATION_MS,
    );
  }

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={handleExportClick}
        className="flex h-9 items-center gap-1.5 rounded-lg border bg-background px-3.5 text-[13px] font-semibold text-foreground shadow-sm transition-colors hover:bg-surface"
      >
        {hasExported ? (
          <>
            <Check className="size-4" />
            <span className="font-medium">Exported {AUDIT_FILE_NAME}</span>
          </>
        ) : (
          <>
            <Download className="size-4 text-secondary" />
            Export Audit (CSV)
          </>
        )}
      </button>
      <button
        type="button"
        className="flex h-9 items-center gap-1.5 rounded-lg border bg-background px-3.5 text-[13px] font-semibold text-foreground shadow-sm transition-colors hover:bg-surface"
      >
        <FolderArchive className="size-4 text-secondary" />
        Download All .ZIP
      </button>
      <Link href="/gallery" className="ui-button h-9 min-h-0 gap-1.5 px-4 py-0 text-[13px] shadow-sm">
        <span>View Drive Gallery</span>
        <ArrowRight className="size-4" />
      </Link>
    </div>
  );
}

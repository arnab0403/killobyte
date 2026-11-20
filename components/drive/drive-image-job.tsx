"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  HardDrive,
  ImageIcon,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";
import type {
  DriveApiError,
  DriveImageJobResponse,
  DriveImageResult,
} from "@/lib/drive-types";

type JobState =
  | { status: "running" }
  | { status: "complete"; data: DriveImageJobResponse }
  | { status: "error"; error: DriveApiError; statusCode: number };

// Formats a byte count as a compact, human-readable file size.
function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Displays one successful or failed image result returned by Express.
function ImageResultRow({ result }: { result: DriveImageResult }) {
  if (!result.success) {
    return (
      <li className="flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4">
        <AlertCircle className="mt-0.5 size-5 shrink-0 text-destructive" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">{result.name}</p>
          <p className="mt-1 text-xs text-destructive">{result.error}</p>
        </div>
      </li>
    );
  }

  return (
    <li className="flex items-center justify-between gap-4 rounded-xl border bg-background p-4">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface text-foreground">
          <ImageIcon className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">{result.name}</p>
          <p className="mt-1 text-xs text-secondary">
            {formatBytes(result.originalBytes)} → {formatBytes(result.optimizedBytes)}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <span className="rounded-full bg-surface-muted px-2.5 py-1 font-mono text-xs font-semibold text-foreground">
          {result.savingPercent >= 0
            ? `${result.savingPercent.toFixed(1)}% smaller`
            : `${Math.abs(result.savingPercent).toFixed(1)}% larger`}
        </span>
        {result.webViewLink && (
          <a
            href={result.webViewLink}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${result.name} in Google Drive`}
            className="flex size-9 items-center justify-center rounded-lg border text-secondary transition-colors hover:bg-surface hover:text-foreground"
          >
            <ExternalLink className="size-4" />
          </a>
        )}
      </div>
    </li>
  );
}

// Converts an image result into a list row with a key that tolerates duplicate Drive names.
function renderImageResult(result: DriveImageResult, index: number) {
  return <ImageResultRow key={`${result.name}-${index}`} result={result} />;
}

// Runs the real Drive optimization job and presents progress, results, and recovery actions.
export function DriveImageJob() {
  const [attempt, setAttempt] = useState(0);
  const [jobState, setJobState] = useState<JobState>({ status: "running" });

  // Starts one backend job whenever the page opens or the user explicitly retries.
  useEffect(() => {
    let isActive = true;

    // Loads the Express job response and ignores it if this view has already unmounted.
    async function runImageJob() {
      setJobState({ status: "running" });
      try {
        const response = await fetch("/api/drive/images/optimize", {
          method: "POST",
          cache: "no-store",
        });
        const payload = (await response.json()) as
          | DriveImageJobResponse
          | DriveApiError;
        if (!isActive) return;
        if (!response.ok) {
          setJobState({
            status: "error",
            error: payload as DriveApiError,
            statusCode: response.status,
          });
          return;
        }
        setJobState({
          status: "complete",
          data: payload as DriveImageJobResponse,
        });
      } catch {
        if (!isActive) return;
        setJobState({
          status: "error",
          error: {
            error: "RequestFailed",
            message: "The optimization request could not be completed.",
          },
          statusCode: 0,
        });
      }
    }

    void runImageJob();
    return () => {
      isActive = false;
    };
  }, [attempt]);

  // Starts a fresh request after an error or completed run.
  function retryJob() {
    setAttempt((currentAttempt) => currentAttempt + 1);
  }

  if (jobState.status === "running") {
    return (
      <section className="ui-panel mx-auto flex w-full max-w-3xl flex-col items-center gap-5 px-6 py-16 text-center">
        <span className="flex size-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <LoaderCircle className="size-8 animate-spin" />
        </span>
        <div>
          <h1 className="text-2xl font-semibold">Optimizing your Drive images</h1>
          <p className="mt-2 max-w-lg text-sm leading-6">
            Images are being downloaded, converted to optimized JPEGs, and synced to
            your managed Drive folder. Keep this page open until the job finishes.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full border bg-background px-3 py-1.5 text-xs text-secondary">
          <HardDrive className="size-4" />
          Sharp · JPEG quality 80 · MozJPEG
        </div>
      </section>
    );
  }

  if (jobState.status === "error") {
    const needsConnection = jobState.statusCode === 401;
    return (
      <section className="ui-panel mx-auto flex w-full max-w-2xl flex-col items-center gap-5 px-6 py-14 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <AlertCircle className="size-7" />
        </span>
        <div>
          <h1 className="text-2xl font-semibold">
            {needsConnection ? "Connect Google Drive first" : "Optimization paused"}
          </h1>
          <p className="mt-2 text-sm leading-6">{jobState.error.message}</p>
        </div>
        {needsConnection ? (
          <Link
            href="/api/drive/connect"
            className="ui-button gap-2"
          >
            <HardDrive className="size-4" />
            Connect Google Drive
          </Link>
        ) : (
          <button type="button" onClick={retryJob} className="ui-button gap-2">
            <RefreshCw className="size-4" />
            Try again
          </button>
        )}
      </section>
    );
  }

  const { data } = jobState;
  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="ui-panel flex flex-col gap-5 p-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <CheckCircle2 className="size-6" />
          </span>
          <div>
            <h1 className="text-2xl font-semibold">Drive optimization complete</h1>
            <p className="mt-1 text-sm">
              {data.succeeded}/{data.total} images were optimized and synced to the
              Google Drive “{data.outputFolder?.name ?? "optimise"}” folder.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={retryJob}
          className="ui-button ui-button-secondary shrink-0 gap-2"
        >
          <RefreshCw className="size-4" />
          Run again
        </button>
      </div>

      {data.results.length > 0 ? (
        <ul className="flex flex-col gap-3">{data.results.map(renderImageResult)}</ul>
      ) : (
        <div className="ui-panel py-14 text-center">
          <ImageIcon className="mx-auto size-8 text-secondary" />
          <h2 className="mt-4 text-lg font-semibold">No images found</h2>
          <p className="mt-1 text-sm">There are no eligible Drive images to process.</p>
        </div>
      )}
    </section>
  );
}

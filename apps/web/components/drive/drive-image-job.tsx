"use client";

import { useEffect, useState } from "react";
import { AnimatedButton, AnimatedLink } from "@/components/motion/animated-action";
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
    <li className="flex items-center justify-between gap-2.5 rounded-xl sm:gap-4 border bg-background p-3 shadow-sm sm:p-4">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent/10 ui-accent-ink">
          <ImageIcon className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">{result.name}</p>
          <p className="mt-1 text-xs text-secondary">
            {formatBytes(result.originalBytes)} → {formatBytes(result.optimizedBytes)}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <span className={`rounded-full px-2 py-1 text-xs font-semibold tabular-nums ${
          result.savingPercent > 0 ? "bg-emerald-100 text-emerald-900" : result.savingPercent < 0 ? "bg-amber-100 text-amber-900" : "bg-surface-muted text-foreground"
        }`}>
          {result.savingPercent > 0
            ? `${result.savingPercent.toFixed(1)}% smaller`
            : result.savingPercent < 0 ? `${Math.abs(result.savingPercent).toFixed(1)}% larger` : "Same size"}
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
      <section className="mx-auto flex w-full max-w-3xl flex-col items-center gap-5 rounded-2xl border border-accent/20 bg-accent/5 px-6 py-16 text-center shadow-sm">
        <span aria-hidden="true" className="flex size-16 items-center justify-center rounded-2xl bg-accent/10 ui-accent-ink">
          <LoaderCircle className="size-8 motion-safe:animate-spin" />
        </span>
        <div>
          <h1 className="text-2xl font-semibold">Optimizing your Drive images</h1>
          <p role="status" className="mt-2 max-w-lg text-sm leading-6">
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
      <section className="mx-auto flex w-full max-w-2xl flex-col items-center gap-5 rounded-2xl border border-destructive/20 bg-destructive/5 px-6 py-14 text-center shadow-sm">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <AlertCircle className="size-7" />
        </span>
        <div>
          <h1 className="text-2xl font-semibold">
            {needsConnection ? "Connect Google Drive first" : "Optimization paused"}
          </h1>
          <p role="alert" className="mt-2 text-sm leading-6">{jobState.error.message}</p>
        </div>
        {needsConnection ? (
          <AnimatedLink href="/api/drive/connect">
            <HardDrive className="size-4" />
            Connect Google Drive
          </AnimatedLink>
        ) : (
          <AnimatedButton onClick={retryJob}>
            <RefreshCw className="size-4" />
            Try again
          </AnimatedButton>
        )}
      </section>
    );
  }

  const { data } = jobState;
  const completionTone = data.failed > 0 ? "amber" : data.succeeded > 0 ? "emerald" : "neutral";
  const CompletionIcon = data.failed > 0 ? AlertCircle : data.succeeded > 0 ? CheckCircle2 : ImageIcon;
  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="flex flex-col gap-5 rounded-2xl border bg-background p-4 shadow-sm sm:p-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-4">
          <span className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${
            completionTone === "amber" ? "bg-amber-100 text-amber-900" : completionTone === "emerald" ? "bg-emerald-100 text-emerald-900" : "bg-surface text-secondary"
          }`}>
            <CompletionIcon aria-hidden="true" className="size-6" />
          </span>
          <div>
            <h1 className="text-2xl font-semibold">Drive optimization complete</h1>
            <p className="mt-1 text-sm leading-6">
              <strong className="font-semibold tabular-nums text-foreground">{data.succeeded}/{data.total}</strong> images were optimized and synced to the
              Google Drive “{data.outputFolder?.name ?? "optimise"}” folder.
            </p>
          </div>
        </div>
        <AnimatedButton
          variant="secondary"
          onClick={retryJob}
          className="shrink-0 self-start md:self-auto"
        >
          <RefreshCw className="size-4" />
          Run again
        </AnimatedButton>
      </div>

      {data.results.length > 0 ? (
        <ul className="flex flex-col gap-3">{data.results.map(renderImageResult)}</ul>
      ) : (
        <div className="rounded-2xl border border-dashed bg-surface/45 px-4 py-14 text-center">
          <ImageIcon className="mx-auto size-8 text-secondary" />
          <h2 className="mt-4 text-lg font-semibold">No images found</h2>
          <p className="mt-1 text-sm">There are no eligible Drive images to process.</p>
        </div>
      )}
    </section>
  );
}

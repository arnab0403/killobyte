import { useEffect, useState } from "react";
import { isActiveCompressionJob, readCompressionJob, type CompressionJob } from "@/lib/api/compression-jobs";

const pollIntervalMs = 2000;
const requestTimeoutMs = 10000;

// Restores the job from its URL ID and follows progress with sequential polls.
export function useCompressionJob(jobId: string) {
  const [job, setJob] = useState<CompressionJob | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Keeps polling while a job is active or the network is temporarily unavailable.
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;

    // Fetches one snapshot and schedules the next read only after this one settles.
    async function poll() {
      try {
        const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(requestTimeoutMs)]);
        const outcome = await readCompressionJob(jobId, signal);
        if (controller.signal.aborted) return;

        if ("job" in outcome) {
          setJob(outcome.job);
          setMessage(null);
          if (!isActiveCompressionJob(outcome.job.status)) return;
        } else {
          setMessage(outcome.message);
          if (!outcome.retryable) return;
        }
      } catch {
        if (controller.signal.aborted) return;
        setMessage("Live progress is temporarily unavailable. Reconnecting…");
      }

      timer = setTimeout(poll, pollIntervalMs);
    }

    void poll();

    // Stops observing this job when the viewer leaves the page.
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [jobId]);

  return { job, message };
}

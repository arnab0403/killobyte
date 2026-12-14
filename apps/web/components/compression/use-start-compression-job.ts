import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  compressionJobPath,
  startCompressionJob,
  type CompressionJobError,
  type CompressionJobImage,
  type CompressionJobSource,
} from "@/lib/api/compression-jobs";

// Starts a persisted job from the gallery, the shared-folder page, or the retry action.
export function useStartCompressionJob() {
  const router = useRouter();
  const submittingRef = useRef(false);
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<CompressionJobError | null>(null);

  // Opens the progress page as soon as Express acknowledges the saved selection.
  async function startJob(images: CompressionJobImage[], source: CompressionJobSource = "drive") {
    if (submittingRef.current || images.length === 0) return;
    submittingRef.current = true;
    setIsStarting(true);
    setError(null);

    try {
      const outcome = await startCompressionJob(images, source);
      if ("jobId" in outcome) {
        router.push(compressionJobPath(outcome.jobId));
        return;
      }
      setError(outcome.error);
    } catch {
      setError({ message: "The job could not be started. Try again or check Activity for an active job.", needsReconnect: false });
    }
    submittingRef.current = false;
    setIsStarting(false);
  }

  return { startJob, isStarting, error };
}

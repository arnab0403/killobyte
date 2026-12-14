import { useCallback, useEffect, useState } from "react";
import { readFreeAllowance, type FreeAllowance } from "@/lib/api/free-usage";

// Tells whether a free visitor has no local compressions left for today.
export function hasReachedDailyLimit(allowance: FreeAllowance | null) {
  return allowance?.plan === "free" && allowance.remaining === 0;
}

// Keeps the visible local-upload IP allowance current after uploads and page changes.
export function useFreeAllowance() {
  const [allowance, setAllowance] = useState<FreeAllowance | null>(null);

  // Refreshes the allowance after a local image or batch finishes, and returns it so callers can react to it.
  const refreshAllowance = useCallback(async (signal?: AbortSignal) => {
    try {
      const currentAllowance = await readFreeAllowance(signal);
      setAllowance(currentAllowance);
      return currentAllowance;
    } catch {
      if (!signal?.aborted) setAllowance(null);
      return null;
    }
  }, []);

  // Loads the allowance for the page's initial visitor.
  useEffect(() => {
    const controller = new AbortController();
    readFreeAllowance(controller.signal)
      .then((currentAllowance) => {
        if (!controller.signal.aborted) setAllowance(currentAllowance);
      })
      .catch(() => {
        if (!controller.signal.aborted) setAllowance(null);
      });
    return () => controller.abort();
  }, [refreshAllowance]);

  return { allowance, refreshAllowance };
}

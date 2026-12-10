import { useCallback, useEffect, useState } from "react";
import { readFreeAllowance, type FreeAllowance } from "@/lib/api/free-usage";

// Keeps the visible local-upload IP allowance current after uploads and page changes.
export function useFreeAllowance() {
  const [allowance, setAllowance] = useState<FreeAllowance | null>(null);

  // Refreshes the allowance after a local image or batch finishes.
  const refreshAllowance = useCallback(async (signal?: AbortSignal) => {
    try {
      setAllowance(await readFreeAllowance(signal));
    } catch {
      if (!signal?.aborted) setAllowance(null);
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

import type { CompressionCapacity } from "./compression.types";

// Counts compressions in progress, so the machine is never asked to do more than it can handle at once.
function createCompressionCapacity(limit: number): CompressionCapacity {
  let activeCount = 0;

  // Takes a slot when one is free and returns the function that gives it back, or null when all are busy.
  function tryReserve() {
    if (activeCount >= limit) return null;
    activeCount += 1;

    let released = false;
    // Gives the slot back once, even if the request both finishes and closes.
    return function release() {
      if (released) return;
      released = true;
      activeCount -= 1;
    };
  }

  // Reports how many slots are taken, for the health check.
  function readActiveCount() {
    return activeCount;
  }

  return { limit, tryReserve, readActiveCount };
}

export = createCompressionCapacity;

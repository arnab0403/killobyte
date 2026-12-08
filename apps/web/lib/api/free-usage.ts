export type FreeAllowance =
  | { plan: "free"; used: number; limit: 10; remaining: number }
  | { plan: "premium"; used: number; limit: null; remaining: null };

// Loads the IP's current allowance, including the signed-in account's plan.
export async function readFreeAllowance(signal?: AbortSignal): Promise<FreeAllowance> {
  const response = await fetch("/api/free-usage", { cache: "no-store", signal });
  if (!response.ok) throw new Error("The free allowance could not be loaded.");
  return (await response.json()) as FreeAllowance;
}

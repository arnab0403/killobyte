import "server-only";

import { readRequiredSetting } from "./config";

// Longer than the API waits for its email provider, so its answer is not cut off.
const requestTimeoutMs = 20_000;

// Reads the API's explanation of a refused action.
async function readFailureMessage(response: Response) {
  const body: unknown = await response.json().catch(() => null);
  if (typeof body === "object" && body !== null && "message" in body && typeof body.message === "string") return body.message;
  return `The API answered with status ${response.status}.`;
}

// Asks the main API to give one beta user access and send the welcome email. Returns the problem, or null when it worked.
export async function requestBetaAccess(betaRequestId: string) {
  const url = new URL(`/api/admin/beta-users/${encodeURIComponent(betaRequestId)}/access`, readRequiredSetting("API_URL"));
  const headers = { Authorization: `Bearer ${readRequiredSetting("ADMIN_API_SECRET")}` };
  try {
    const response = await fetch(url, { method: "POST", headers, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(requestTimeoutMs) });
    return response.ok ? null : await readFailureMessage(response);
  } catch {
    return "The Killobyte API could not be reached. Refresh to check the status before trying again.";
  }
}

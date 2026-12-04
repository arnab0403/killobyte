import "server-only";

import type { CompressionJobSummary } from "./compression-jobs";
import { buildDriveBackendUrl } from "./drive-backend";
import { readServerAuthenticationCookieHeader } from "./session-cookie";

// Reads recent jobs for the current browser session directly from Express.
export async function getRecentJobs(): Promise<CompressionJobSummary[]> {
  const authenticationCookies = await readServerAuthenticationCookieHeader();
  if (!authenticationCookies) return [];

  const response = await fetch(buildDriveBackendUrl("/api/jobs"), {
    headers: { Cookie: authenticationCookies },
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Job history is unavailable.");
  const payload = (await response.json()) as { jobs: CompressionJobSummary[] };
  return payload.jobs;
}

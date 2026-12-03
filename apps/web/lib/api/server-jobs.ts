import "server-only";

import type { DriveImageResult } from "@/lib/drive-types";
import { buildDriveBackendUrl } from "./drive-backend";
import { readServerAuthenticationCookieHeader } from "./session-cookie";

export type JobRecord = {
  _id: string;
  status: "running" | "completed" | "partial" | "failed";
  requested: number;
  succeeded: number;
  failed: number;
  results: DriveImageResult[];
  startedAt: string;
  finishedAt?: string;
};

// Reads recent jobs for the current browser session directly from Express.
export async function getRecentJobs(): Promise<JobRecord[]> {
  const authenticationCookies = await readServerAuthenticationCookieHeader();
  if (!authenticationCookies) return [];

  const response = await fetch(buildDriveBackendUrl("/api/jobs"), {
    headers: { Cookie: authenticationCookies },
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Job history is unavailable.");
  const payload = (await response.json()) as { jobs: JobRecord[] };
  return payload.jobs;
}

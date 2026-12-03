import "server-only";

import { cookies } from "next/headers";
import type { DriveImageResult } from "@/lib/drive-types";
import { buildDriveBackendUrl } from "./drive-backend";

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
  const sessionCookie = (await cookies()).get("killobyte_session")?.value;
  if (!sessionCookie) return [];

  const response = await fetch(buildDriveBackendUrl("/api/jobs"), {
    headers: { Cookie: `killobyte_session=${encodeURIComponent(sessionCookie)}` },
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Job history is unavailable.");
  const payload = (await response.json()) as { jobs: JobRecord[] };
  return payload.jobs;
}

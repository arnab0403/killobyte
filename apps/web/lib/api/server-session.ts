import "server-only";

import { cookies } from "next/headers";
import { buildDriveBackendUrl } from "./drive-backend";

export type CurrentSession = {
  user: { id: string; name: string; email: string; avatarUrl: string | null };
  drive: { connected: boolean; status: "connected" | "not-connected" | "expired" | "limited" };
  stats: { imagesOptimized: number; totalBytesSaved: number };
  currentJob: {
    id: string;
    status: "running" | "completed" | "partial" | "failed";
    requested: number;
    succeeded: number;
    failed: number;
    startedAt: string;
    finishedAt: string | null;
  } | null;
};

// Validates the browser's Express session before rendering a private workspace page.
export async function getCurrentSession(): Promise<CurrentSession | null> {
  const sessionCookie = (await cookies()).get("killobyte_session")?.value;
  if (!sessionCookie) return null;

  try {
    const response = await fetch(buildDriveBackendUrl("/api/me"), {
      headers: { Cookie: `killobyte_session=${encodeURIComponent(sessionCookie)}` },
      cache: "no-store",
    });
    if (!response.ok) return null;

    return (await response.json()) as CurrentSession;
  } catch {
    return null;
  }
}

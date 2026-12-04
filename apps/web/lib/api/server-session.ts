import "server-only";

import type { CompressionJobStatus } from "./compression-jobs";
import { buildDriveBackendUrl } from "./drive-backend";
import { readServerAuthenticationCookieHeader } from "./session-cookie";

export type CurrentSession = {
  user: { id: string; name: string; email: string; avatarUrl: string | null };
  drive: { connected: boolean; status: "connected" | "not-connected" | "expired" | "limited" };
  stats: { imagesOptimized: number; totalBytesSaved: number };
  currentJob: {
    id: string;
    status: CompressionJobStatus;
    requested: number;
    succeeded: number;
    failed: number;
    startedAt: string;
    finishedAt: string | null;
  } | null;
};

// Validates the browser's Express session before rendering a private workspace page.
export async function getCurrentSession(): Promise<CurrentSession | null> {
  const authenticationCookies = await readServerAuthenticationCookieHeader();
  if (!authenticationCookies) return null;

  try {
    const response = await fetch(buildDriveBackendUrl("/api/me"), {
      headers: { Cookie: authenticationCookies },
      cache: "no-store",
    });
    if (!response.ok) return null;

    return (await response.json()) as CurrentSession;
  } catch {
    return null;
  }
}

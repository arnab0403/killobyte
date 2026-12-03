import "server-only";

import { cookies } from "next/headers";
import { buildDriveBackendUrl } from "@/lib/drive-backend";

export type CurrentSession = {
  user: { id: string; name: string; email: string; avatarUrl: string | null };
  drive: { connected: boolean; status: "connected" | "not-connected" | "expired" | "limited" };
};

// Validates the browser's Express session before rendering a private workspace page.
export async function getCurrentSession(): Promise<CurrentSession | null> {
  const sessionCookie = (await cookies()).get("killobyte_session")?.value;
  if (!sessionCookie) return null;

  try {
    const response = await fetch(buildDriveBackendUrl("/api/auth/session"), {
      headers: { Cookie: `killobyte_session=${encodeURIComponent(sessionCookie)}` },
      cache: "no-store",
    });
    if (!response.ok) return null;

    const session = (await response.json()) as { user: CurrentSession["user"] | null; drive: CurrentSession["drive"] };
    return session.user ? { user: session.user, drive: session.drive } : null;
  } catch {
    return null;
  }
}

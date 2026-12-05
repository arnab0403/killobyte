export type BrowserSession = {
  user: { id: string; name: string; email: string; avatarUrl: string | null } | null;
  drive: { connected: boolean; status: "connected" | "not-connected" | "expired" | "limited" };
};

// Reads the browser's current account from the same-origin auth proxy.
export async function readBrowserSession(signal?: AbortSignal) {
  const response = await fetch("/api/auth/session", { cache: "no-store", signal });
  if (!response.ok) throw new Error("Session request failed.");
  return (await response.json()) as BrowserSession;
}

// Ends the browser's Express session through the same-origin auth proxy.
export async function endBrowserSession() {
  const response = await fetch("/api/auth/logout", { method: "POST" });
  if (!response.ok) throw new Error("Sign-out failed.");
}

// Starts the identity-only Google sign-in redirect.
export function startGoogleSignIn() {
  window.location.assign(new URL("/api/auth/google", window.location.origin));
}

// Starts or renews Drive permission for the already signed-in Google account.
export function connectGoogleDrive() {
  window.location.assign(new URL("/api/auth/google/drive", window.location.origin));
}

// Removes the signed-in account's stored Google Drive grant through the auth proxy.
export async function disconnectGoogleDrive() {
  const response = await fetch("/api/auth/drive/disconnect", { method: "POST" });
  if (!response.ok) throw new Error("Drive disconnect failed.");
}

// Reconnects Drive and asks the OAuth callback to return to a particular job.
export function connectGoogleDriveForJob(jobId: string) {
  const url = new URL("/api/auth/google/drive", window.location.origin);
  url.searchParams.set("jobId", jobId);
  window.location.assign(url);
}

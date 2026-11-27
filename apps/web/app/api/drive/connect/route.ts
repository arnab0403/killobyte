import { buildDriveBackendUrl } from "@/lib/drive-backend";

// Redirects the browser to Express so its OAuth state cookie remains on the backend origin.
export function GET() {
  return Response.redirect(buildDriveBackendUrl("/api/auth/google"), 302);
}

// Leaves the app with a full page load so Google redirects and session cookies work.
export function connectGoogleDrive() {
  window.location.assign(new URL("/api/auth/google/drive", window.location.origin));
}

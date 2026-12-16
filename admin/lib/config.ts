import "server-only";

// Reads a setting that the dashboard cannot work without.
export function readRequiredSetting(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} must be set. See .env.example.`);
  return value;
}

// Reads the address the dashboard is served from, which Google sends admins back to.
export function readAdminOrigin() {
  return new URL(readRequiredSetting("ADMIN_ORIGIN")).origin;
}

// Checks an email address against the list of allowed admins; an empty list allows nobody.
export function isAdminEmail(email: string) {
  const adminEmails = (process.env.ADMIN_EMAILS ?? "").split(",").map((entry) => entry.trim().toLowerCase()).filter(Boolean);
  return adminEmails.includes(email.trim().toLowerCase());
}

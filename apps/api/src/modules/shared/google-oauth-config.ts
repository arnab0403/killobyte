import fs = require("node:fs");
import process = require("node:process");

type GoogleCredentialFile = { web?: { client_id?: string; client_secret?: string } };
type GoogleOAuthConfig = { clientId: string; clientSecret: string };

let cachedConfig: GoogleOAuthConfig | null = null;

// Reads the server-only OAuth credentials once for sign-in and Drive token refresh.
function readGoogleOAuthConfig(): GoogleOAuthConfig {
  if (cachedConfig) return cachedConfig;

  const credentialsPath = process.env.GOOGLE_CREDENTIALS_FILE || "credential.json";
  const credentials = JSON.parse(fs.readFileSync(credentialsPath, "utf8")) as GoogleCredentialFile | null;
  const { client_id: clientId, client_secret: clientSecret } = credentials?.web ?? {};
  if (!clientId || typeof clientId !== "string" || !clientSecret || typeof clientSecret !== "string") {
    throw new Error("Google Web OAuth credentials are missing.");
  }
  cachedConfig = { clientId, clientSecret };
  return cachedConfig;
}

export = { readGoogleOAuthConfig };

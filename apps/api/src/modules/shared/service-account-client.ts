import fs = require("node:fs");
import process = require("node:process");
import googleapis = require("googleapis");

type ServiceAccountKeyFile = { client_email?: unknown; private_key?: unknown } | null;
type ServiceAccount = {
  email: string;
  auth: InstanceType<typeof googleapis.google.auth.JWT>;
  drive: ReturnType<typeof googleapis.google.drive>;
};

// The service account only reads what users shared with it; compressed copies are saved with each user's own grant.
const driveReadScope = "https://www.googleapis.com/auth/drive.readonly";

let cachedServiceAccount: ServiceAccount | null = null;

// Reads the service account's key file, which must stay out of git and out of Docker images.
function readServiceAccountKey() {
  const keyPath = process.env.GOOGLE_SERVICE_ACCOUNT_FILE || "service-account.json";
  const key = JSON.parse(fs.readFileSync(keyPath, "utf8")) as ServiceAccountKeyFile;
  if (typeof key?.client_email !== "string" || typeof key.private_key !== "string") {
    throw new Error("The Google service account key file is missing its email or private key.");
  }
  return { email: key.client_email, privateKey: key.private_key };
}

// Builds the service account's Drive client once and reuses it, so its access token is shared between requests.
function readServiceAccount() {
  if (cachedServiceAccount) return cachedServiceAccount;
  const { email, privateKey } = readServiceAccountKey();
  const auth = new googleapis.google.auth.JWT({ email, key: privateKey, scopes: [driveReadScope] });
  cachedServiceAccount = { email, auth, drive: googleapis.google.drive({ version: "v3", auth }) };
  return cachedServiceAccount;
}

// Gives repositories a Drive client that sees only the items users shared with Killobyte.
function createServiceAccountDrive() {
  return readServiceAccount().drive;
}

// Returns the address users share their folders with, for the sharing instructions.
function readServiceAccountEmail() {
  return readServiceAccount().email;
}

// Returns the service account's current access token, for downloading thumbnails that need an authorization header.
async function readServiceAccountAccessToken() {
  const { token } = await readServiceAccount().auth.getAccessToken();
  if (!token) throw new Error("Google did not return a service account access token.");
  return token;
}

// Fails startup early when the shared-folder trial is on but the key file is missing or unreadable.
function assertServiceAccountConfigured() {
  readServiceAccountKey();
}

export = { createServiceAccountDrive, readServiceAccountEmail, readServiceAccountAccessToken, assertServiceAccountConfigured };

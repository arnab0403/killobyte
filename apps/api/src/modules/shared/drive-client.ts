import crypto = require("node:crypto");
import googleapis = require("googleapis");
import googleOAuthConfig = require("./google-oauth-config");

type OAuth2Client = InstanceType<typeof googleapis.google.auth.OAuth2>;

const maxCachedClients = 200;
const authClients = new Map<string, OAuth2Client>();

// Identifies clients in the cache without using raw refresh tokens as keys.
function cacheKey(refreshToken: string) {
  return crypto.createHash("sha256").update(refreshToken).digest("hex");
}

// Reuses Google's client so requests share its current token and refresh work.
function readAuthClient(refreshToken: string) {
  const key = cacheKey(refreshToken);
  const existing = authClients.get(key);
  if (existing) return existing;

  const { clientId, clientSecret } = googleOAuthConfig.readGoogleOAuthConfig();
  const auth = new googleapis.google.auth.OAuth2(clientId, clientSecret);
  auth.setCredentials({ refresh_token: refreshToken });

  if (authClients.size >= maxCachedClients) {
    const oldestKey = authClients.keys().next().value;
    if (oldestKey) authClients.delete(oldestKey);
  }
  authClients.set(key, auth);
  return auth;
}

// Gives Drive calls an OAuth client that refreshes the user's short-lived access automatically.
function createDriveClient(refreshToken: string) {
  return googleapis.google.drive({ version: "v3", auth: readAuthClient(refreshToken) });
}

// Returns a fresh short-lived access token for the browser's Google Picker. It always asks Google for a new one,
// so access the user removed at Google is noticed now instead of handing the Picker a cached token Google will refuse.
async function readAccessToken(refreshToken: string) {
  const auth = readAuthClient(refreshToken);
  // Dropping the cached access token makes the next call refresh with Google; other users of this client simply refresh too.
  auth.setCredentials({ refresh_token: refreshToken });
  const { token } = await auth.getAccessToken();
  if (!token) throw new Error("Google did not return an access token.");
  return { accessToken: token, expiresAt: auth.credentials.expiry_date ?? null };
}

// Drops the credentials held in this process after Drive permission is lost.
function forgetDriveClient(refreshToken: string) {
  authClients.delete(cacheKey(refreshToken));
}

// Revokes the grant at Google and evicts the local client even when Google returns an error.
async function revokeRefreshToken(refreshToken: string) {
  try {
    await readAuthClient(refreshToken).revokeToken(refreshToken);
  } finally {
    forgetDriveClient(refreshToken);
  }
}

export = { createDriveClient, readAccessToken, forgetDriveClient, revokeRefreshToken };

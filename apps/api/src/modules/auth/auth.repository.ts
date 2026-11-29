import fs = require("node:fs/promises");
import process = require("node:process");
import googleapis = require("googleapis");

type GoogleCredentialFile = {
  web?: { client_id?: string; client_secret?: string };
};

type GoogleAuthorizationOptions = {
  redirectUri: string;
  scopes: string[];
  state: string;
  nonce: string;
};

// Reads the server-only Web OAuth credentials when a sign-in needs them.
async function createGoogleClient(redirectUri: string) {
  const credentialsPath = process.env.GOOGLE_CREDENTIALS_FILE || "credential.json";
  const credentials = JSON.parse(
    await fs.readFile(credentialsPath, "utf8"),
  ) as GoogleCredentialFile | null;
  const { client_id: clientId, client_secret: clientSecret } = credentials?.web ?? {};

  if (!clientId || typeof clientId !== "string" || !clientSecret || typeof clientSecret !== "string") {
    throw new Error("Google Web OAuth credentials are missing.");
  }

  return {
    client: new googleapis.google.auth.OAuth2(clientId, clientSecret, redirectUri),
    clientId,
  };
}

// Uses Google's client to turn the sign-in options into a redirect URL and PKCE verifier.
async function createGoogleAuthorization({
  redirectUri,
  scopes,
  state,
  nonce,
}: GoogleAuthorizationOptions) {
  const { client } = await createGoogleClient(redirectUri);
  const { codeVerifier, codeChallenge } = await client.generateCodeVerifierAsync();

  if (!codeChallenge) throw new Error("The Google sign-in challenge could not be generated.");

  const url = new URL(client.generateAuthUrl({
    scope: scopes,
    state,
    prompt: "select_account",
  }));
  url.searchParams.set("nonce", nonce);
  url.searchParams.set("code_challenge", codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");

  return { url: url.href, codeVerifier };
}

// Exchanges the code and uses Google's SDK to verify the ID token for our OAuth client.
async function exchangeGoogleCode(redirectUri: string, code: string, codeVerifier: string) {
  const { client, clientId } = await createGoogleClient(redirectUri);
  const { tokens } = await client.getToken({ code, codeVerifier });
  if (!tokens.id_token) throw new Error("Google did not return an ID token.");

  const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: clientId });
  return { identity: ticket.getPayload(), tokens };
}

export = { createGoogleAuthorization, exchangeGoogleCode };

import googleapis = require("googleapis");
import googleOAuthConfig = require("../shared/google-oauth-config");

type GoogleAuthorizationOptions = {
  redirectUri: string;
  scopes: string[];
  state: string;
  nonce: string;
  offlineAccess: boolean;
  loginHint?: string;
};

// Binds the configured Google Web OAuth client to the sign-in callback URL.
function createGoogleClient(redirectUri: string) {
  const { clientId, clientSecret } = googleOAuthConfig.readGoogleOAuthConfig();
  return {
    client: new googleapis.google.auth.OAuth2(clientId, clientSecret, redirectUri),
    clientId,
  };
}

// Keeps account choice for regular requests while sending a known account straight to Drive consent.
function buildPromptOptions(offlineAccess: boolean, loginHint: string | undefined) {
  if (!offlineAccess) return { prompt: "select_account" };
  const driveOptions = { access_type: "offline" as const, include_granted_scopes: true };
  if (loginHint) return { ...driveOptions, prompt: "consent", login_hint: loginHint };
  return { ...driveOptions, prompt: "consent select_account" };
}

// Uses Google's client to turn the sign-in options into a redirect URL and PKCE verifier.
async function createGoogleAuthorization({
  redirectUri,
  scopes,
  state,
  nonce,
  offlineAccess,
  loginHint,
}: GoogleAuthorizationOptions) {
  const { client } = createGoogleClient(redirectUri);
  const { codeVerifier, codeChallenge } = await client.generateCodeVerifierAsync();

  if (!codeChallenge) throw new Error("The Google sign-in challenge could not be generated.");

  const url = new URL(client.generateAuthUrl({
    scope: scopes,
    state,
    ...buildPromptOptions(offlineAccess, loginHint),
  }));
  url.searchParams.set("nonce", nonce);
  url.searchParams.set("code_challenge", codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");

  return { url: url.href, codeVerifier };
}

// Exchanges the code and uses Google's SDK to verify the ID token for our OAuth client.
async function exchangeGoogleCode(redirectUri: string, code: string, codeVerifier: string) {
  const { client, clientId } = createGoogleClient(redirectUri);
  const { tokens } = await client.getToken({ code, codeVerifier });
  if (!tokens.id_token) throw new Error("Google did not return an ID token.");

  const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: clientId });
  return { identity: ticket.getPayload(), tokens };
}

export = { createGoogleAuthorization, exchangeGoogleCode };

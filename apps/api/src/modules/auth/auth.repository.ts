import googleapis = require("googleapis");
import googleOAuthConfig = require("../shared/google-oauth-config");

type GoogleAuthorizationOptions = {
  redirectUri: string;
  scopes: string[];
  state: string;
  nonce: string;
  offlineAccess: boolean;
};

// Binds the configured Google Web OAuth client to the sign-in callback URL.
function createGoogleClient(redirectUri: string) {
  const { clientId, clientSecret } = googleOAuthConfig.readGoogleOAuthConfig();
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
  offlineAccess,
}: GoogleAuthorizationOptions) {
  const { client } = createGoogleClient(redirectUri);
  const { codeVerifier, codeChallenge } = await client.generateCodeVerifierAsync();

  if (!codeChallenge) throw new Error("The Google sign-in challenge could not be generated.");

  const url = new URL(client.generateAuthUrl({
    scope: scopes,
    state,
    // Requests a fresh grant only when the user explicitly connects Drive.
    ...(offlineAccess
      ? { access_type: "offline", prompt: "consent select_account", include_granted_scopes: true }
      : { prompt: "select_account" }),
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

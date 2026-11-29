import googleapis = require("googleapis");

// Creates a Drive client that acts with the signed-in user's access token.
function createDriveClient(accessToken: string) {
  const auth = new googleapis.google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });
  return googleapis.google.drive({ version: "v3", auth });
}

export = { createDriveClient };

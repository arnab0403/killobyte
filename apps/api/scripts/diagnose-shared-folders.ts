// Shows what Killobyte's service account can see, for testing the shared-folder trial from a terminal.
//   npm run diagnose:shared-folders                    lists every item shared with the service account, by sharer
//   npm run diagnose:shared-folders -- you@gmail.com   discovers and saves that user's shared images
import databaseService = require("../src/modules/database/database.service");
import serviceAccountClient = require("../src/modules/shared/service-account-client");
import sharedFoldersRepository = require("../src/modules/shared-folders/shared-folders.repository");
import sharedFoldersService = require("../src/modules/shared-folders/shared-folders.service");

// Prints each item shared directly with the service account, grouped by the person who shared it.
async function listEverySharedItem() {
  const items = await sharedFoldersRepository.listItemsSharedWithServiceAccount();
  console.log(`${items.length} item(s) shared directly with the service account.`);
  for (const item of items) {
    const sharer = item.sharingUser?.emailAddress ?? item.owners?.[0]?.emailAddress ?? "unknown";
    const kind = item.mimeType === "application/vnd.google-apps.folder" ? "folder" : item.mimeType;
    console.log(`  ${sharer}  ${kind}  ${item.name}`);
  }
}

// Runs the real discovery for one signed-in user, found by email, and prints what was saved.
async function discoverForUser(email: string) {
  const { client } = await databaseService.connectDatabase();
  try {
    await sharedFoldersRepository.ensureIndexes();
    const user = await databaseService.getDatabase().collection<{ _id: string; email: string }>("users").findOne({ email });
    if (!user) {
      console.log(`No Killobyte user with email ${email}. Sign in to the app with that account first.`);
      return;
    }
    const startedAt = Date.now();
    const summary = await sharedFoldersService.discoverSharedImages(user._id, user.email);
    console.log(`Discovery took ${((Date.now() - startedAt) / 1000).toFixed(1)} s:`, summary);
  } finally {
    await client.close();
  }
}

// Picks the mode from the command line and reports failures without printing credentials.
async function main() {
  console.log(`Service account: ${serviceAccountClient.readServiceAccountEmail()}`);
  const email = process.argv[2];
  if (email) await discoverForUser(email);
  else await listEverySharedItem();
}

main().catch((error: unknown) => {
  const status = (error as { status?: number; response?: { status?: number } })?.status
    ?? (error as { response?: { status?: number } })?.response?.status;
  console.error(`Diagnostic failed${status ? ` (Google status ${status})` : ""}:`, error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

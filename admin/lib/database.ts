import "server-only";

import { MongoClient } from "mongodb";
import { readRequiredSetting } from "./config";

// Survives code reloads in development, so each save does not open another connection pool.
const globalStore = globalThis as typeof globalThis & { killobyteAdminMongo?: MongoClient };

// Returns the main app's database. The driver connects on the first query and reuses its connections.
export function getDatabase() {
  globalStore.killobyteAdminMongo ??= new MongoClient(readRequiredSetting("MONGODB_URI"), {
    appName: "killobyte-admin",
    serverSelectionTimeoutMS: 5000,
  });
  return globalStore.killobyteAdminMongo.db(process.env.MONGODB_DB_NAME || "killobyte");
}

// Closes the connection so test processes can exit.
export async function closeDatabase() {
  await globalStore.killobyteAdminMongo?.close();
  globalStore.killobyteAdminMongo = undefined;
}

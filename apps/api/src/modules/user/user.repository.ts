import databaseService = require("../database/database.service");
import type { UserRecord } from "./user.types";

// Returns the collection that owns the persisted Google account profiles.
function users() {
  return databaseService.getDatabase().collection<UserRecord>("users");
}

// Creates a profile once and refreshes its Google identity on later logins.
async function upsertUser(identity: Pick<UserRecord, "_id" | "name" | "email" | "avatarUrl">) {
  const now = new Date();
  await users().updateOne(
    { _id: identity._id },
    {
      $set: { name: identity.name, email: identity.email, avatarUrl: identity.avatarUrl, lastLoginAt: now },
      $setOnInsert: { createdAt: now, imagesOptimized: 0, totalBytesSaved: 0 },
    },
    { upsert: true },
  );
  return users().findOne({ _id: identity._id });
}

// Reads the current profile and totals for one signed-in account.
function findUserById(userId: string) {
  return users().findOne({ _id: userId });
}

export = { upsertUser, findUserById };

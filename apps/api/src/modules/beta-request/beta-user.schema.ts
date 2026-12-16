import mongoose = require("mongoose");
import databaseService = require("../database/database.service");
import type { BetaUserRecord } from "./beta-request.types";

const betaUserSchema = new mongoose.Schema<BetaUserRecord>({
  fullName: { type: String, required: true },
  email: { type: String, required: true },
  githubUsername: { type: String, default: null },
  wantsToContribute: { type: Boolean, required: true },
  status: { type: String, required: true, enum: ["pending", "verified"] },
  ip: { type: String, required: true },
  requestedAt: { type: Date, required: true },
  verifiedAt: { type: Date, default: null },
  confirmationSentAt: { type: Date, default: null },
  adminNotifiedAt: { type: Date, default: null },
  accessGrantedAt: { type: Date, default: null },
  accessEmailStartedAt: { type: Date, default: null },
  codeHash: { type: String, default: null },
  codeExpiresAt: { type: Date, default: null },
  failedAttempts: { type: Number, required: true, default: 0, min: 0 },
  lastCodeSentAt: { type: Date, required: true },
  sendCount: { type: Number, required: true, default: 0 },
  sendWindowStartedAt: { type: Date, required: true },
}, { collection: "betaUsers", versionKey: false });

// One record per email address, however many times the form is submitted.
betaUserSchema.index({ email: 1 }, { unique: true });
// Lets the per-IP limit count recent submissions without scanning the collection.
betaUserSchema.index({ ip: 1, lastCodeSentAt: 1 });

// Returns the model for the betaUsers collection, which keeps every beta form submission permanently.
function betaUserModel() {
  const connection = databaseService.getSchemaConnection();
  return (connection.models.BetaUser as mongoose.Model<BetaUserRecord> | undefined)
    ?? connection.model<BetaUserRecord>("BetaUser", betaUserSchema);
}

export = { betaUserModel };

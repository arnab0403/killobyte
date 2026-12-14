import mongoose = require("mongoose");
import databaseService = require("../database/database.service");

type CompressionReservation = { key: string; expiresAt: Date };
type FreeCompressionUsageRecord = {
  ip: string;
  // The UTC day ("YYYY-MM-DD") that count belongs to; absent on records written before the limit became daily.
  day?: string;
  count: number;
  reservations: CompressionReservation[];
  completedKeys: string[];
  createdAt: Date;
  updatedAt: Date;
};
type VisitorIpRecord = { ip: string; firstSeenAt: Date; lastSeenAt: Date };

const reservationSchema = new mongoose.Schema({
  key: { type: String, required: true },
  expiresAt: { type: Date, required: true },
}, { _id: false });

const freeCompressionUsageSchema = new mongoose.Schema({
  ip: { type: String, required: true },
  day: { type: String },
  count: { type: Number, required: true, default: 0, min: 0 },
  reservations: { type: [reservationSchema], default: [] },
  completedKeys: { type: [String], default: [] },
  createdAt: { type: Date, required: true },
  updatedAt: { type: Date, required: true },
}, { collection: "freeCompressionUsage", versionKey: false });
freeCompressionUsageSchema.index({ ip: 1 }, { unique: true });

const visitorIpSchema = new mongoose.Schema({
  ip: { type: String, required: true },
  firstSeenAt: { type: Date, required: true },
  lastSeenAt: { type: Date, required: true },
}, { collection: "visitorIps", versionKey: false });
visitorIpSchema.index({ ip: 1 }, { unique: true });

// Returns the model that stores one free-compression counter per IP address.
function freeCompressionUsageModel() {
  const connection = databaseService.getSchemaConnection();
  return (connection.models.FreeCompressionUsage as mongoose.Model<FreeCompressionUsageRecord> | undefined)
    ?? connection.model<FreeCompressionUsageRecord>("FreeCompressionUsage", freeCompressionUsageSchema);
}

// Returns the model that stores one website visit record per distinct IP address.
function visitorIpModel() {
  const connection = databaseService.getSchemaConnection();
  return (connection.models.VisitorIp as mongoose.Model<VisitorIpRecord> | undefined)
    ?? connection.model<VisitorIpRecord>("VisitorIp", visitorIpSchema);
}

export = { freeCompressionUsageModel, visitorIpModel };

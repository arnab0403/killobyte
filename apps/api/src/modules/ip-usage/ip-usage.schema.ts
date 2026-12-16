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
// One IP address's visits on one India calendar day, deleted by MongoDB once expiresAt passes.
type DailyVisitRecord = { day: string; ip: string; visits: number; firstSeenAt: Date; lastSeenAt: Date; expiresAt: Date };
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

const dailyVisitSchema = new mongoose.Schema({
  day: { type: String, required: true },
  ip: { type: String, required: true },
  visits: { type: Number, required: true, min: 0 },
  firstSeenAt: { type: Date, required: true },
  lastSeenAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true },
}, { collection: "dailyVisits", versionKey: false });
dailyVisitSchema.index({ day: 1, ip: 1 }, { unique: true });
dailyVisitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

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

// Returns the model that stores one record per IP address per day, for daily visitor reports.
function dailyVisitModel() {
  const connection = databaseService.getSchemaConnection();
  return (connection.models.DailyVisit as mongoose.Model<DailyVisitRecord> | undefined)
    ?? connection.model<DailyVisitRecord>("DailyVisit", dailyVisitSchema);
}

export = { freeCompressionUsageModel, visitorIpModel, dailyVisitModel };

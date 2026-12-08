import process = require("node:process");
import mongodb = require("mongodb");
import mongoose = require("mongoose");

let database: mongodb.Db | null = null;
let schemaConnection: mongoose.Connection | null = null;

// Connects once at startup before repositories or sessions are used.
async function connectDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI must be set before starting the API.");

  const dbName = process.env.MONGODB_DB_NAME || "killobyte";
  // Mongoose owns the client so its models and the existing native repositories share it.
  schemaConnection = await mongoose.createConnection(uri, { dbName }).asPromise();
  const client = schemaConnection.getClient() as unknown as mongodb.MongoClient;
  database = client.db(dbName);
  return { client, dbName };
}

// Gives repositories the database that was connected during startup.
function getDatabase() {
  if (!database) throw new Error("MongoDB is not connected.");
  return database;
}

// Gives Mongoose models the same database and client as the existing repositories.
function getSchemaConnection() {
  if (!schemaConnection) throw new Error("MongoDB is not connected.");
  return schemaConnection;
}

export = { connectDatabase, getDatabase, getSchemaConnection };

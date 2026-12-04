import process = require("node:process");
import mongodb = require("mongodb");

let database: mongodb.Db | null = null;

// Connects once at startup before repositories or sessions are used.
async function connectDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI must be set before starting the API.");

  const client = new mongodb.MongoClient(uri);
  await client.connect();
  const dbName = process.env.MONGODB_DB_NAME || "killobyte";
  database = client.db(dbName);
  return { client, dbName };
}

// Gives repositories the database that was connected during startup.
function getDatabase() {
  if (!database) throw new Error("MongoDB is not connected.");
  return database;
}

export = { connectDatabase, getDatabase };

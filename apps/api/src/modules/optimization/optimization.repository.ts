import databaseService = require("../database/database.service");
import type { OptimizationJobRecord, OptimizationResultRecord } from "./optimization.types";

// Returns the per-image records used to keep totals safe across retries.
function results() {
  return databaseService.getDatabase().collection<OptimizationResultRecord>("optimizationResults");
}

// Returns the batch records used by the Activity and current-job screens.
function jobs() {
  return databaseService.getDatabase().collection<OptimizationJobRecord>("optimizationJobs");
}

// Prevents duplicate per-image totals and supports recent jobs by user.
async function ensureIndexes() {
  await results().createIndex({ userId: 1, sourceFileId: 1 }, { unique: true });
  await jobs().createIndex({ userId: 1, startedAt: -1 });
}

export = { results, jobs, ensureIndexes };

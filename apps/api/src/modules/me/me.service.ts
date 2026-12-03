import authService = require("../auth/auth.service");
import optimizationRepository = require("../optimization/optimization.repository");
import optimizationService = require("../optimization/optimization.service");
import userRepository = require("../user/user.repository");
import type { DriveAccess } from "../auth/auth.types";

// Combines a verified profile with its current Drive and optimization state.
async function readAccount(userId: string, driveAccess: DriveAccess | undefined) {
  await optimizationService.syncUserTotals(userId);
  const [user, latestJob] = await Promise.all([
    userRepository.findUserById(userId),
    optimizationRepository.findLatestJobByUser(userId),
  ]);
  if (!user) return null;

  return {
    user: { id: user._id, name: user.name, email: user.email, avatarUrl: user.avatarUrl },
    drive: authService.describeDriveAccess(driveAccess),
    stats: { imagesOptimized: user.imagesOptimized, totalBytesSaved: user.totalBytesSaved },
    currentJob: latestJob
      ? {
          id: latestJob._id,
          status: latestJob.status,
          requested: latestJob.requested,
          succeeded: latestJob.succeeded,
          failed: latestJob.failed,
          startedAt: latestJob.startedAt,
          finishedAt: latestJob.finishedAt ?? null,
        }
      : null,
  };
}

export = { readAccount };

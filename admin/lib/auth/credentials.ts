import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";
import { readRequiredSetting, readSecretSetting } from "../config";

const minimumPasswordLength = 12;

// Reads the one ID and password that open the dashboard.
export function readAdminCredentials() {
  return { adminId: readRequiredSetting("ADMIN_ID"), password: readSecretSetting("ADMIN_PASSWORD", minimumPasswordLength) };
}

// Compares two values without revealing, through timing, how much of a guess was right.
function isSameText(expected: string, received: string) {
  return timingSafeEqual(createHash("sha256").update(expected).digest(), createHash("sha256").update(received).digest());
}

// Checks a typed ID and password. Both are always compared, so the answer never hints at which one was wrong.
export function matchesAdminCredentials(adminId: string, password: string) {
  const expected = readAdminCredentials();
  const isIdCorrect = isSameText(expected.adminId, adminId.trim());
  const isPasswordCorrect = isSameText(expected.password, password.trim());
  return isIdCorrect && isPasswordCorrect;
}

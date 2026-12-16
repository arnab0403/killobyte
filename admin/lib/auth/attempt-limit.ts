import "server-only";

const maxFailedAttempts = 20;
const windowMs = 15 * 60_000;
let failedAttemptTimes: number[] = [];

// Reports whether too many wrong passwords were typed recently. The limit covers everyone together,
// because guesses can come from many addresses. People who are already signed in are not affected.
export function isSignInBlocked(now = Date.now()) {
  failedAttemptTimes = failedAttemptTimes.filter((time) => now - time < windowMs);
  return failedAttemptTimes.length >= maxFailedAttempts;
}

// Counts one wrong ID or password.
export function recordFailedSignIn(now = Date.now()) {
  failedAttemptTimes.push(now);
}

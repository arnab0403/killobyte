// India Standard Time is always UTC+05:30, with no daylight saving changes.
const indiaOffsetMs = 5.5 * 60 * 60_000;
const dayMs = 24 * 60 * 60_000;
const anonymousRetentionDays = 90;

// Names the calendar day in India ("YYYY-MM-DD") that admin reports group activity by.
function readReportingDay(now: Date) {
  return new Date(now.getTime() + indiaOffsetMs).toISOString().slice(0, 10);
}

// Decides when a daily record that is tied only to an IP address must be deleted.
function readAnonymousExpiry(now: Date) {
  return new Date(now.getTime() + anonymousRetentionDays * dayMs);
}

export = { readReportingDay, readAnonymousExpiry };

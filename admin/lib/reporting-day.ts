// India Standard Time is always UTC+05:30. The API stores daily records under the same calendar days.
export const indiaTimeZone = "+05:30";
const indiaOffsetMs = 5.5 * 60 * 60_000;
const dayMs = 24 * 60 * 60_000;

// Names the calendar day in India ("YYYY-MM-DD") for a moment in time.
export function readReportingDay(date: Date) {
  return new Date(date.getTime() + indiaOffsetMs).toISOString().slice(0, 10);
}

// Finds the moment a reporting day began in India.
export function readDayStart(day: string) {
  return new Date(Date.parse(`${day}T00:00:00Z`) - indiaOffsetMs);
}

// Lists consecutive days, oldest first and ending today, so days without activity still appear in charts.
export function listRecentDays(count: number, now = new Date()) {
  return Array.from({ length: count }, (_, index) => readReportingDay(new Date(now.getTime() - (count - 1 - index) * dayMs)));
}

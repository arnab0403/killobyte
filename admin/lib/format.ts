const numberFormat = new Intl.NumberFormat("en-IN");
const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });
const dayFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

// Shows a count with Indian digit grouping.
export function formatCount(count: number) {
  return numberFormat.format(count);
}

// Shows a moment as its calendar date in India.
export function formatDate(date: Date) {
  return dateFormat.format(date);
}

// Shows a stored reporting day, which is already an India calendar day, as "16 Dec".
export function formatDay(day: string) {
  return dayFormat.format(new Date(`${day}T00:00:00Z`));
}

// Shows how much smaller the copies are than their originals.
export function formatSavedShare(originalBytes: number, bytesSaved: number) {
  return originalBytes > 0 ? `${Math.round((bytesSaved / originalBytes) * 100)}%` : "—";
}

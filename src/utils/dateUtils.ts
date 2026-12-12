/**
 * Formats a Date object as local "YYYY-MM-DD" (avoiding UTC timezone shifts).
 */
export function formatDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Returns today's date in local "YYYY-MM-DD" format.
 */
export function getTodayDateString(): string {
  return formatDateKey(new Date());
}

/**
 * Parses a "YYYY-MM-DD" string into a local Date at midnight.
 */
export function parseDateKey(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Shifts a "YYYY-MM-DD" date string by `days` (+/-).
 */
export function shiftDateString(dateStr: string, days: number): string {
  const date = parseDateKey(dateStr);
  date.setDate(date.getDate() + days);
  return formatDateKey(date);
}

/**
 * Formats a human-readable header date, e.g. "Friday, Dec 11".
 */
export function formatHeaderDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(date);
}

/**
 * Formats minutes as hours string for capacity display, e.g. 90 -> "1.5h", 0 -> "0.0h".
 */
export function formatHours(minutes: number): string {
  const hours = minutes / 60;
  if (hours <= 0) return "0.0h";
  return `${hours.toFixed(1)}h`;
}

/**
 * Formats logged task duration compactly in tabular numerals, e.g. 15 -> "15m", 60 -> "1h", 90 -> "1h 30m".
 */
export function formatLoggedDuration(minutes: number): string {
  if (minutes <= 0) return "0m";
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

/**
 * Formats an idea creation timestamp calmly (e.g., "2:15 PM" if today, or "Dec 11" otherwise).
 */
export function formatIdeaTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  const isToday = formatDateKey(date) === formatDateKey(new Date());

  if (isToday) {
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

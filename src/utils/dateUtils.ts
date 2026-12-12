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

export interface HeatmapDayCell {
  date: string;
  dayOfWeek: number; // 0 = Sun .. 6 = Sat
  isToday: boolean;
  isFuture: boolean;
  shortLabel: string; // e.g. "Sat, Dec 12"
}

export interface TwelveWeekGridData {
  weeks: HeatmapDayCell[][];
  startDate: string;
  endDate: string;
  monthLabels: { colIndex: number; label: string }[];
}

/**
 * Builds a 12-week (12 columns x 7 Sun-Sat rows) calendar grid ending on the current week.
 */
export function buildTwelveWeekGrid(
  todayDateStr: string = getTodayDateString()
): TwelveWeekGridData {
  const today = parseDateKey(todayDateStr);
  const todayDow = today.getDay(); // 0 (Sun) .. 6 (Sat)

  // End of current week (Saturday)
  const endOfGrid = new Date(today);
  endOfGrid.setDate(today.getDate() + (6 - todayDow));

  // Start of 12-week window (Sunday 11 weeks before current week's Sunday = 83 days before endOfGrid)
  const startOfGrid = new Date(endOfGrid);
  startOfGrid.setDate(endOfGrid.getDate() - 83);

  const dayFormatter = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const monthFormatter = new Intl.DateTimeFormat("en-US", {
    month: "short",
  });

  const weeks: HeatmapDayCell[][] = [];
  const monthLabels: { colIndex: number; label: string }[] = [];
  let lastMonthSeen = -1;
  let lastLabelCol = -10;

  const cursor = new Date(startOfGrid);
  for (let col = 0; col < 12; col++) {
    const weekCol: HeatmapDayCell[] = [];
    for (let row = 0; row < 7; row++) {
      const dateStr = formatDateKey(cursor);
      const month = cursor.getMonth();

      if (month !== lastMonthSeen) {
        if (col - lastLabelCol >= 2) {
          monthLabels.push({
            colIndex: col,
            label: monthFormatter.format(cursor),
          });
          lastLabelCol = col;
        }
        lastMonthSeen = month;
      }

      weekCol.push({
        date: dateStr,
        dayOfWeek: row,
        isToday: dateStr === todayDateStr,
        isFuture: dateStr > todayDateStr,
        shortLabel: dayFormatter.format(cursor),
      });

      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(weekCol);
  }

  return {
    weeks,
    startDate: formatDateKey(startOfGrid),
    endDate: formatDateKey(endOfGrid),
    monthLabels,
  };
}

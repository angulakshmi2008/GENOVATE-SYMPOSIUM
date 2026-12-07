const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

/**
 * Formats an ISO YYYY-MM-DD date string without constructing a Date object,
 * preventing any UTC/local timezone shift across browsers and servers.
 */
export function formatOfficialDate(isoDate?: string | null): string | null {
  if (!isoDate) return null;
  const trimmed = isoDate.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return trimmed;
  const [, year, monthStr, dayStr] = match;
  const monthIdx = Number(monthStr) - 1;
  const monthName = MONTH_NAMES[monthIdx];
  if (!monthName) return trimmed;
  return `${dayStr} ${monthName} ${year}`;
}

export function formatEventScheduleLabel(
  eventDate?: string | null,
  timing?: string | null,
  fallbackSchedule?: string | null
): string | null {
  const formattedDate = formatOfficialDate(eventDate);
  const cleanTiming = timing?.trim() || null;
  if (formattedDate && cleanTiming) {
    return `${formattedDate} • ${cleanTiming}`;
  }
  if (formattedDate) return formattedDate;
  if (cleanTiming) return cleanTiming;
  return fallbackSchedule?.trim() || null;
}

export function formatDisplayTime(timeStr?: string | null): string {
  if (!timeStr) return 'To be confirmed';
  const match = /^(\d{2}):(\d{2})/.exec(timeStr.trim());
  if (!match) return timeStr;
  const h = Number(match[1]);
  const m = match[2];
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${suffix} IST`;
}

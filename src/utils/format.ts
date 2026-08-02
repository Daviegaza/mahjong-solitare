// ─── Formatting & Date Helpers ──────────────────────────────────────────────

/** Formats milliseconds as M:SS or MM:SS (e.g. 3:42). */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

/** Formats milliseconds as HH:MM:SS (e.g. 04:32:15). */
export function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((v) => v.toString().padStart(2, '0')).join(':');
}

/** Formats a number with thousands separators (e.g. 12,450). */
export function formatNumber(value: number): string {
  return Math.round(value).toLocaleString();
}

/** Local date key in YYYY-MM-DD form (used for daily challenges / history). */
export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Parses a YYYY-MM-DD key back into a local Date. */
export function fromDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** Adds days to a date (mutates a copy). */
export function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

/** True when `key` is the day immediately before `todayKey`. */
export function isYesterdayKey(key: string, todayKey: string): boolean {
  if (!key) return false;
  return toDateKey(addDays(fromDateKey(todayKey), -1)) === key;
}

/** Milliseconds until the end of the local day containing `ts`. */
export function endOfDay(ts: number): number {
  const date = new Date(ts);
  date.setHours(23, 59, 59, 999);
  return date.getTime();
}

/** Milliseconds until the end of the next Sunday (end of the current week). */
export function endOfWeek(ts: number): number {
  const date = new Date(ts);
  const daysUntilSunday = (7 - date.getDay()) % 7;
  date.setDate(date.getDate() + daysUntilSunday);
  date.setHours(23, 59, 59, 999);
  return date.getTime();
}

/** Formats a timestamp or date key as "Aug 2, 2026". */
export function formatDate(input: number | string): string {
  const date = typeof input === 'number' ? new Date(input) : fromDateKey(input);
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

/** Formats a timestamp as "Aug 2". */
export function formatShortDate(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

import { DEFAULT_TIMEZONE } from '../constants/defaults';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Returns the current calendar date as YYYY-MM-DD in Asia/Kuala_Lumpur (UTC+8),
 * avoiding UTC midnight rollover bugs between 00:00 and 07:59 MYT.
 */
export function todayMYT(now: Date = new Date(), timeZone: string = DEFAULT_TIMEZONE): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(now);
}

/**
 * Returns the current hour (0-23) in Asia/Kuala_Lumpur.
 */
export function currentHourMYT(now: Date = new Date(), timeZone: string = DEFAULT_TIMEZONE): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const hourPart = parts.find((p) => p.type === 'hour')?.value ?? '9';
  return Number.parseInt(hourPart, 10);
}

export function getMYTGreeting(now: Date = new Date(), timeZone: string = DEFAULT_TIMEZONE): string {
  const hour = currentHourMYT(now, timeZone);
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function isValidISODate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const [yStr, mStr, dStr] = value.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function parseISODateUTC(isoDate: string): Date {
  if (!isValidISODate(isoDate)) {
    throw new Error(`Invalid ISO date: ${isoDate}`);
  }
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!));
}

export function formatUTCDateAsISO(date: Date): string {
  const y = String(date.getUTCFullYear()).padStart(4, '0');
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(isoDate: string, days: number): string {
  const dt = parseISODateUTC(isoDate);
  dt.setUTCDate(dt.getUTCDate() + days);
  return formatUTCDateAsISO(dt);
}

export function getMonthKey(isoDate: string): string {
  if (!isValidISODate(isoDate)) {
    throw new Error(`Invalid ISO date: ${isoDate}`);
  }
  return isoDate.slice(0, 7);
}

export function getQuarterForMonth(month: number): 1 | 2 | 3 | 4 {
  if (month < 1 || month > 12) {
    throw new Error(`Invalid month: ${month}`);
  }
  return (Math.floor((month - 1) / 3) + 1) as 1 | 2 | 3 | 4;
}

/**
 * Formats an ISO calendar date (YYYY-MM-DD) cleanly for human display.
 * Uses UTC midday anchor so timezone offsets never shift the calendar date.
 */
export function formatDisplayDate(
  isoDate: string,
  options: Intl.DateTimeFormatOptions = {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  },
): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const anchor = new Date(Date.UTC(y!, m! - 1, d!, 12, 0, 0));
  return new Intl.DateTimeFormat('en-MY', {
    ...options,
    timeZone: 'UTC',
  }).format(anchor);
}

/**
 * Formats a UTC ISO 8601 audit timestamp for display in Asia/Kuala_Lumpur.
 */
export function formatMYTDateTime(
  utcIsoTimestamp: string,
  timeZone: string = DEFAULT_TIMEZONE,
): string {
  const date = new Date(utcIsoTimestamp);
  if (Number.isNaN(date.getTime())) return utcIsoTimestamp;
  return new Intl.DateTimeFormat('en-MY', {
    timeZone,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

export function nowUTCISO(): string {
  return new Date().toISOString();
}

import type { CalendarEvent, EventOccurrence } from '../schemas/events';
import { addDaysISO, formatUTCDateAsISO, parseISODateUTC } from './my-time';

function diffDaysISO(startISO: string, endISO: string): number {
  const start = parseISODateUTC(startISO).getTime();
  const end = parseISODateUTC(endISO).getTime();
  return Math.max(0, Math.round((end - start) / 86_400_000));
}

function daysInMonthUTC(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

function addMonthsClamped(baseISO: string, monthsToAdd: number): string {
  const [yStr, mStr, dStr] = baseISO.split('-');
  const baseYear = Number(yStr);
  const baseMonthIndex = Number(mStr) - 1;
  const baseDay = Number(dStr);

  const totalMonths = baseYear * 12 + baseMonthIndex + monthsToAdd;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonthIndex = totalMonths % 12;
  const maxDay = daysInMonthUTC(targetYear, targetMonthIndex);
  const clampedDay = Math.min(baseDay, maxDay);

  return formatUTCDateAsISO(new Date(Date.UTC(targetYear, targetMonthIndex, clampedDay)));
}

function addYearsClamped(baseISO: string, yearsToAdd: number): string {
  return addMonthsClamped(baseISO, yearsToAdd * 12);
}

/**
 * Expands a single canonical event into occurrences intersecting [windowStart, windowEnd].
 * Supports none, daily, weekly, monthly (month-end clamped), and yearly recurrence.
 */
export function expandEventOccurrences(
  event: CalendarEvent,
  windowStart: string,
  windowEnd: string,
  maxOccurrences = 400,
): EventOccurrence[] {
  if (windowEnd < windowStart) return [];

  const durationDays = diffDaysISO(event.startDate, event.endDate);
  const effectiveEndLimit =
    event.recurrenceUntil && event.recurrenceUntil < windowEnd
      ? event.recurrenceUntil
      : windowEnd;

  const makeOccurrence = (occStart: string): EventOccurrence => ({
    occurrenceId: `${event.id}_${occStart}`,
    eventId: event.id,
    title: event.title,
    description: event.description,
    category: event.category,
    color: event.color,
    startDate: occStart,
    endDate: durationDays > 0 ? addDaysISO(occStart, durationDays) : occStart,
    startTime: event.startTime,
    endTime: event.endTime,
    allDay: event.allDay,
    recurrence: event.recurrence,
    location: event.location,
    reminderMinutes: event.reminderMinutes,
  });

  if (event.recurrence === 'none') {
    if (event.endDate >= windowStart && event.startDate <= windowEnd) {
      return [makeOccurrence(event.startDate)];
    }
    return [];
  }

  if (event.startDate > effectiveEndLimit) {
    return [];
  }

  const occurrences: EventOccurrence[] = [];
  let step = 0;

  // Fast-forward step counter if event started long before windowStart
  if (event.startDate < windowStart) {
    const gapDays = diffDaysISO(event.startDate, windowStart);
    if (event.recurrence === 'daily') {
      step = Math.max(0, gapDays - durationDays - 1);
    } else if (event.recurrence === 'weekly') {
      step = Math.max(0, Math.floor((gapDays - durationDays) / 7) - 1);
    } else if (event.recurrence === 'monthly') {
      step = Math.max(0, Math.floor(gapDays / 31) - 1);
    } else if (event.recurrence === 'yearly') {
      step = Math.max(0, Math.floor(gapDays / 366) - 1);
    }
  }

  let safety = 0;
  while (occurrences.length < maxOccurrences && safety < 2000) {
    safety++;
    let occStart: string;
    if (event.recurrence === 'daily') {
      occStart = addDaysISO(event.startDate, step);
    } else if (event.recurrence === 'weekly') {
      occStart = addDaysISO(event.startDate, step * 7);
    } else if (event.recurrence === 'monthly') {
      occStart = addMonthsClamped(event.startDate, step);
    } else {
      occStart = addYearsClamped(event.startDate, step);
    }

    if (occStart > effectiveEndLimit) break;

    const occEnd = durationDays > 0 ? addDaysISO(occStart, durationDays) : occStart;
    if (occEnd >= windowStart && occStart <= windowEnd) {
      occurrences.push(makeOccurrence(occStart));
    }

    step++;
  }

  return occurrences;
}

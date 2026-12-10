import type { HabitFrequency, HabitStats } from '../schemas/habits';
import { addDaysISO, formatUTCDateAsISO, parseISODateUTC } from './my-time';

/**
 * Returns the Monday (YYYY-MM-DD) of the ISO week containing `isoDate`.
 */
export function getWeekStartISO(isoDate: string): string {
  const dt = parseISODateUTC(isoDate);
  const dow = dt.getUTCDay(); // 0=Sun..6=Sat
  const offsetToMon = (dow + 6) % 7;
  return addDaysISO(isoDate, -offsetToMon);
}

/**
 * Returns the 7 ISO dates (Mon..Sun) for the week containing `isoDate`.
 */
export function getWeekDatesISO(isoDate: string): string[] {
  const monday = getWeekStartISO(isoDate);
  return Array.from({ length: 7 }, (_, i) => addDaysISO(monday, i));
}

/**
 * Returns all ISO dates (YYYY-MM-DD) for a given YYYY-MM month key.
 */
export function getMonthDatesISO(monthKey: string): string[] {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr);
  const monthIndex = Number(mStr) - 1;
  const days = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  return Array.from({ length: days }, (_, i) =>
    formatUTCDateAsISO(new Date(Date.UTC(year, monthIndex, i + 1))),
  );
}

export function computeHabitStats(
  config: { frequencyType: HabitFrequency; targetPerWeek: number },
  completedDates: readonly string[],
  referenceDate: string,
): HabitStats {
  const uniqueDates = Array.from(new Set(completedDates)).sort();
  const dateSet = new Set(uniqueDates);
  const completedToday = dateSet.has(referenceDate);

  const currentWeekStart = getWeekStartISO(referenceDate);
  const currentWeekEnd = addDaysISO(currentWeekStart, 6);
  const completionsThisWeek = uniqueDates.filter(
    (d) => d >= currentWeekStart && d <= currentWeekEnd,
  ).length;

  if (config.frequencyType === 'daily') {
    // Current streak anchored at today if logged, otherwise yesterday (grace period)
    let currentStreak = 0;
    let cursor = completedToday ? referenceDate : addDaysISO(referenceDate, -1);
    while (dateSet.has(cursor)) {
      currentStreak++;
      cursor = addDaysISO(cursor, -1);
    }

    // Best streak across all logged dates
    let bestStreak = 0;
    let run = 0;
    let prev: string | null = null;
    for (const d of uniqueDates) {
      if (prev && addDaysISO(prev, 1) === d) {
        run++;
      } else {
        run = 1;
      }
      if (run > bestStreak) bestStreak = run;
      prev = d;
    }

    // 30-day completion rate (inclusive of referenceDate)
    const start30 = addDaysISO(referenceDate, -29);
    const count30 = uniqueDates.filter((d) => d >= start30 && d <= referenceDate).length;
    const completionRate30d = Math.min(100, Math.round((count30 / 30) * 100));

    return {
      currentStreak,
      bestStreak,
      streakUnit: 'days',
      completionRate30d,
      completionsThisWeek,
      totalCompletions: uniqueDates.length,
      completedToday,
    };
  }

  // Weekly habit (targetPerWeek times per ISO week)
  const target = Math.max(1, Math.min(7, config.targetPerWeek));
  const countsByWeek = new Map<string, number>();
  for (const d of uniqueDates) {
    const wk = getWeekStartISO(d);
    countsByWeek.set(wk, (countsByWeek.get(wk) ?? 0) + 1);
  }

  const qualifyingWeeks = Array.from(countsByWeek.entries())
    .filter(([, c]) => c >= target)
    .map(([wk]) => wk)
    .sort();
  const qualifyingSet = new Set(qualifyingWeeks);

  // Grace period: if current week already hit target, anchor there; else check last week
  let currentStreak = 0;
  let weekCursor = qualifyingSet.has(currentWeekStart)
    ? currentWeekStart
    : addDaysISO(currentWeekStart, -7);

  while (qualifyingSet.has(weekCursor)) {
    currentStreak++;
    weekCursor = addDaysISO(weekCursor, -7);
  }

  let bestStreak = 0;
  let run = 0;
  let prevWeek: string | null = null;
  for (const wk of qualifyingWeeks) {
    if (prevWeek && addDaysISO(prevWeek, 7) === wk) {
      run++;
    } else {
      run = 1;
    }
    if (run > bestStreak) bestStreak = run;
    prevWeek = wk;
  }

  // Last 4 weeks completion rate against 4 * target
  const start28 = addDaysISO(referenceDate, -27);
  const count28 = uniqueDates.filter((d) => d >= start28 && d <= referenceDate).length;
  const completionRate30d = Math.min(100, Math.round((count28 / (target * 4)) * 100));

  return {
    currentStreak,
    bestStreak,
    streakUnit: 'weeks',
    completionRate30d,
    completionsThisWeek,
    totalCompletions: uniqueDates.length,
    completedToday,
  };
}

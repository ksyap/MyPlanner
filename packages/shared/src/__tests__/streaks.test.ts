import { describe, expect, it } from 'vitest';
import { computeHabitStats, getWeekDatesISO, getWeekStartISO } from '../dates/streaks';

describe('Habit streak & consistency calculator', () => {
  it('computes daily streak with morning grace period when today is not yet logged', () => {
    const dates = ['2027-01-10', '2027-01-11', '2027-01-12'];
    // Checking on 2027-01-13 before logging today still preserves 3-day streak
    const statsMorning = computeHabitStats(
      { frequencyType: 'daily', targetPerWeek: 7 },
      dates,
      '2027-01-13',
    );
    expect(statsMorning.currentStreak).toBe(3);
    expect(statsMorning.bestStreak).toBe(3);
    expect(statsMorning.completedToday).toBe(false);

    // Once 2027-01-13 is logged, streak advances to 4
    const statsLogged = computeHabitStats(
      { frequencyType: 'daily', targetPerWeek: 7 },
      [...dates, '2027-01-13'],
      '2027-01-13',
    );
    expect(statsLogged.currentStreak).toBe(4);
    expect(statsLogged.completedToday).toBe(true);
  });

  it('tracks best streak separately when a daily streak is broken', () => {
    const dates = [
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
      '2027-01-04',
      '2027-01-05',
      // gap on Jan 6
      '2027-01-07',
      '2027-01-08',
    ];
    const stats = computeHabitStats(
      { frequencyType: 'daily', targetPerWeek: 7 },
      dates,
      '2027-01-08',
    );
    expect(stats.currentStreak).toBe(2);
    expect(stats.bestStreak).toBe(5);
  });

  it('computes weekly habit streaks (3x/week) with active week grace period', () => {
    // Week 1 (Mon 2027-01-04): 3 logs -> met
    // Week 2 (Mon 2027-01-11): 3 logs -> met
    // Week 3 (Mon 2027-01-18): 1 log so far on Tue 2027-01-19 -> grace period keeps 2-week streak
    const dates = [
      '2027-01-04',
      '2027-01-06',
      '2027-01-08',
      '2027-01-11',
      '2027-01-13',
      '2027-01-15',
      '2027-01-19',
    ];
    const stats = computeHabitStats(
      { frequencyType: 'weekly', targetPerWeek: 3 },
      dates,
      '2027-01-19',
    );
    expect(stats.streakUnit).toBe('weeks');
    expect(stats.currentStreak).toBe(2);
    expect(stats.bestStreak).toBe(2);
    expect(stats.completionsThisWeek).toBe(1);
  });

  it('returns Monday-anchored ISO week dates', () => {
    // 2027-01-06 is Wednesday -> Monday is 2027-01-04
    expect(getWeekStartISO('2027-01-06')).toBe('2027-01-04');
    const week = getWeekDatesISO('2027-01-06');
    expect(week).toHaveLength(7);
    expect(week[0]).toBe('2027-01-04');
    expect(week[6]).toBe('2027-01-10');
  });
});

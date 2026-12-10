import { describe, expect, it } from 'vitest';
import {
  addDaysISO,
  formatDisplayDate,
  getMYTGreeting,
  getMonthKey,
  getQuarterForMonth,
  isValidISODate,
  todayMYT,
} from '../dates/my-time';

describe('MYT date & timezone helpers', () => {
  it('resolves Asia/Kuala_Lumpur date accurately across UTC midnight boundary', () => {
    // 2027-01-01 16:30 UTC is 2027-01-02 00:30 MYT (UTC+8)
    const utcEvening = new Date('2027-01-01T16:30:00.000Z');
    expect(todayMYT(utcEvening)).toBe('2027-01-02');

    // 2027-01-01 15:59 UTC is 2027-01-01 23:59 MYT
    const utcBeforeMidnightMYT = new Date('2027-01-01T15:59:00.000Z');
    expect(todayMYT(utcBeforeMidnightMYT)).toBe('2027-01-01');
  });

  it('computes greeting based on Asia/Kuala_Lumpur hour', () => {
    expect(getMYTGreeting(new Date('2027-03-10T01:00:00.000Z'))).toBe('Good morning'); // 09:00 MYT
    expect(getMYTGreeting(new Date('2027-03-10T06:00:00.000Z'))).toBe('Good afternoon'); // 14:00 MYT
    expect(getMYTGreeting(new Date('2027-03-10T12:00:00.000Z'))).toBe('Good evening'); // 20:00 MYT
  });

  it('validates ISO calendar dates including 2027 non-leap February', () => {
    expect(isValidISODate('2027-02-28')).toBe(true);
    expect(isValidISODate('2027-02-29')).toBe(false);
    expect(isValidISODate('2027-13-01')).toBe(false);
    expect(isValidISODate('2027-1-1')).toBe(false);
  });

  it('adds days safely across month and year boundaries', () => {
    expect(addDaysISO('2027-02-28', 1)).toBe('2027-03-01');
    expect(addDaysISO('2027-12-31', 1)).toBe('2028-01-01');
    expect(addDaysISO('2027-01-01', -1)).toBe('2026-12-31');
  });

  it('extracts month keys, quarters, and human display strings', () => {
    expect(getMonthKey('2027-08-31')).toBe('2027-08');
    expect(getQuarterForMonth(1)).toBe(1);
    expect(getQuarterForMonth(4)).toBe(2);
    expect(getQuarterForMonth(9)).toBe(3);
    expect(getQuarterForMonth(12)).toBe(4);
    expect(formatDisplayDate('2027-08-31')).toContain('2027');
  });
});

import { describe, expect, it } from 'vitest';
import { expandEventOccurrences } from '../dates/recurrence';
import type { CalendarEvent } from '../schemas/events';

function makeEvent(overrides: Partial<CalendarEvent>): CalendarEvent {
  return {
    id: 'evt-1',
    title: 'Sample Event',
    description: null,
    category: 'Personal',
    color: '#2E5E4E',
    startDate: '2027-01-01',
    endDate: '2027-01-01',
    startTime: '09:00',
    endTime: '10:00',
    allDay: false,
    recurrence: 'none',
    recurrenceUntil: null,
    reminderMinutes: 30,
    location: null,
    createdAt: '2027-01-01T00:00:00.000Z',
    updatedAt: '2027-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('Calendar recurrence expansion', () => {
  it('expands weekly events inside window and stops at recurrenceUntil', () => {
    const evt = makeEvent({
      startDate: '2027-01-04',
      endDate: '2027-01-04',
      recurrence: 'weekly',
      recurrenceUntil: '2027-01-20',
    });

    const occurrences = expandEventOccurrences(evt, '2027-01-01', '2027-01-31');
    expect(occurrences.map((o) => o.startDate)).toEqual([
      '2027-01-04',
      '2027-01-11',
      '2027-01-18',
    ]);
  });

  it('clamps monthly day-31 events cleanly onto 2027-02-28 and 2027-04-30', () => {
    const evt = makeEvent({
      startDate: '2027-01-31',
      endDate: '2027-01-31',
      recurrence: 'monthly',
    });

    const occurrences = expandEventOccurrences(evt, '2027-01-01', '2027-05-01');
    expect(occurrences.map((o) => o.startDate)).toEqual([
      '2027-01-31',
      '2027-02-28',
      '2027-03-31',
      '2027-04-30',
    ]);
  });

  it('preserves multi-day span across yearly recurrence', () => {
    const evt = makeEvent({
      startDate: '2026-12-30',
      endDate: '2027-01-02',
      allDay: true,
      recurrence: 'yearly',
    });

    const occurrences = expandEventOccurrences(evt, '2027-01-01', '2027-12-31');
    expect(occurrences).toHaveLength(2);
    expect(occurrences[0]).toMatchObject({ startDate: '2026-12-30', endDate: '2027-01-02' });
    expect(occurrences[1]).toMatchObject({ startDate: '2027-12-30', endDate: '2028-01-02' });
  });
});

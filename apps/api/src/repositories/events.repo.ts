import { and, asc, eq, gte, lte, ne, or } from 'drizzle-orm';
import {
  expandEventOccurrences,
  nowUTCISO,
  type CalendarEvent,
  type CreateEventInput,
  type EventOccurrence,
  type RecurrenceRule,
  type UpdateEventInput,
} from '@myplanner/shared';
import type { AppDb } from '../db';
import { events } from '../db/schema';

type EventRow = typeof events.$inferSelect;

export function toCalendarEvent(row: EventRow): CalendarEvent {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? null,
    category: row.category,
    color: row.color,
    startDate: row.startDate,
    endDate: row.endDate,
    startTime: row.startTime ?? null,
    endTime: row.endTime ?? null,
    allDay: row.allDay,
    recurrence: row.recurrence as RecurrenceRule,
    recurrenceUntil: row.recurrenceUntil ?? null,
    reminderMinutes: row.reminderMinutes ?? null,
    location: row.location ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function listEventsInWindow(
  db: AppDb,
  from: string,
  to: string,
): Promise<{ events: CalendarEvent[]; occurrences: EventOccurrence[] }> {
  const rows = await db
    .select()
    .from(events)
    .where(
      or(
        and(lte(events.startDate, to), gte(events.endDate, from)),
        and(ne(events.recurrence, 'none'), lte(events.startDate, to)),
      ),
    )
    .orderBy(asc(events.startDate), asc(events.startTime));

  const canonical = rows.map(toCalendarEvent);
  const occurrences: EventOccurrence[] = [];

  for (const evt of canonical) {
    occurrences.push(...expandEventOccurrences(evt, from, to));
  }

  occurrences.sort((a, b) => {
    const dateCmp = a.startDate.localeCompare(b.startDate);
    if (dateCmp !== 0) return dateCmp;
    if (a.allDay && !b.allDay) return -1;
    if (!a.allDay && b.allDay) return 1;
    return (a.startTime ?? '').localeCompare(b.startTime ?? '');
  });

  return { events: canonical, occurrences };
}

export async function getEventById(db: AppDb, id: string): Promise<CalendarEvent | null> {
  const rows = await db.select().from(events).where(eq(events.id, id)).limit(1);
  return rows[0] ? toCalendarEvent(rows[0]) : null;
}

export async function createEvent(db: AppDb, input: CreateEventInput): Promise<CalendarEvent> {
  const now = nowUTCISO();
  const endDate = input.endDate ?? input.startDate;
  const allDay = input.allDay ?? true;

  const row: typeof events.$inferInsert = {
    id: crypto.randomUUID(),
    title: input.title,
    description: input.description ?? null,
    category: input.category ?? 'Personal',
    color: input.color ?? '#2E5E4E',
    startDate: input.startDate,
    endDate,
    startTime: allDay ? null : (input.startTime ?? '09:00'),
    endTime: allDay ? null : (input.endTime ?? '10:00'),
    allDay,
    recurrence: input.recurrence ?? 'none',
    recurrenceUntil: input.recurrence === 'none' ? null : (input.recurrenceUntil ?? null),
    reminderMinutes: input.reminderMinutes ?? null,
    location: input.location ?? null,
    createdAt: now,
    updatedAt: now,
  };

  await db.insert(events).values(row);
  return toCalendarEvent(row as EventRow);
}

export async function updateEvent(
  db: AppDb,
  id: string,
  input: UpdateEventInput,
): Promise<CalendarEvent | null> {
  const existing = await getEventById(db, id);
  if (!existing) return null;

  const nextStart = input.startDate ?? existing.startDate;
  const nextEnd = input.endDate ?? existing.endDate;
  if (nextEnd < nextStart) {
    throw new Error('INVALID_DATE_RANGE');
  }

  const nextAllDay = input.allDay !== undefined ? input.allDay : existing.allDay;
  const nextStartTime = nextAllDay
    ? null
    : input.startTime !== undefined
      ? input.startTime
      : existing.startTime;
  const nextEndTime = nextAllDay
    ? null
    : input.endTime !== undefined
      ? input.endTime
      : existing.endTime;

  if (!nextAllDay && nextStart === nextEnd && nextStartTime && nextEndTime && nextEndTime <= nextStartTime) {
    throw new Error('INVALID_TIME_RANGE');
  }

  const nextRecurrence = input.recurrence ?? existing.recurrence;
  const patch: Partial<typeof events.$inferInsert> = {
    updatedAt: nowUTCISO(),
    startDate: nextStart,
    endDate: nextEnd,
    allDay: nextAllDay,
    startTime: nextStartTime,
    endTime: nextEndTime,
    recurrence: nextRecurrence,
    recurrenceUntil:
      nextRecurrence === 'none'
        ? null
        : input.recurrenceUntil !== undefined
          ? input.recurrenceUntil
          : existing.recurrenceUntil,
  };

  if (input.title !== undefined) patch.title = input.title;
  if (input.description !== undefined) patch.description = input.description;
  if (input.category !== undefined) patch.category = input.category;
  if (input.color !== undefined) patch.color = input.color;
  if (input.reminderMinutes !== undefined) patch.reminderMinutes = input.reminderMinutes;
  if (input.location !== undefined) patch.location = input.location;

  await db.update(events).set(patch).where(eq(events.id, id));
  return getEventById(db, id);
}

export async function deleteEvent(db: AppDb, id: string): Promise<boolean> {
  const existing = await getEventById(db, id);
  if (!existing) return false;
  await db.delete(events).where(eq(events.id, id));
  return true;
}

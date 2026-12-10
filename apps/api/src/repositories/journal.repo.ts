import { and, desc, eq, gte, lte } from 'drizzle-orm';
import {
  nowUTCISO,
  type JournalEntry,
  type ListJournalQuery,
  type UpsertJournalEntryInput,
} from '@myplanner/shared';
import type { AppDb } from '../db';
import { journalEntries } from '../db/schema';

type JournalRow = typeof journalEntries.$inferSelect;

function parseStringArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((v): v is string => typeof v === 'string');
    }
  } catch {
    // Fallback to empty
  }
  return [];
}

function toJournalEntry(row: JournalRow): JournalEntry {
  return {
    id: row.id,
    date: row.date,
    title: row.title,
    contentMarkdown: row.contentMarkdown,
    mood: row.mood ?? null,
    gratitude: parseStringArray(row.gratitudeJson),
    reflection: row.reflection,
    memorableMoments: row.memorableMoments,
    lessonsLearned: row.lessonsLearned,
    tags: parseStringArray(row.tagsJson),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function listJournalEntries(
  db: AppDb,
  query: Partial<ListJournalQuery> = {},
): Promise<JournalEntry[]> {
  const conditions = [];
  if (query.mood !== undefined) {
    conditions.push(eq(journalEntries.mood, query.mood));
  }
  if (query.from) {
    conditions.push(gte(journalEntries.date, query.from));
  }
  if (query.to) {
    conditions.push(lte(journalEntries.date, query.to));
  }

  const rows = await db
    .select()
    .from(journalEntries)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(journalEntries.date));

  let entries = rows.map(toJournalEntry);

  if (query.search) {
    const needle = query.search.toLowerCase();
    entries = entries.filter(
      (entry) =>
        entry.title.toLowerCase().includes(needle) ||
        entry.contentMarkdown.toLowerCase().includes(needle) ||
        entry.reflection.toLowerCase().includes(needle) ||
        entry.memorableMoments.toLowerCase().includes(needle) ||
        entry.lessonsLearned.toLowerCase().includes(needle) ||
        entry.gratitude.some((g) => g.toLowerCase().includes(needle)) ||
        entry.tags.some((t) => t.toLowerCase().includes(needle)),
    );
  }

  return entries;
}

export async function getJournalByDate(db: AppDb, date: string): Promise<JournalEntry | null> {
  const rows = await db
    .select()
    .from(journalEntries)
    .where(eq(journalEntries.date, date))
    .limit(1);
  return rows[0] ? toJournalEntry(rows[0]) : null;
}

export async function upsertJournalEntry(
  db: AppDb,
  date: string,
  input: UpsertJournalEntryInput,
): Promise<JournalEntry> {
  const existingRows = await db
    .select()
    .from(journalEntries)
    .where(eq(journalEntries.date, date))
    .limit(1);

  const now = nowUTCISO();
  const existing = existingRows[0];

  if (!existing) {
    const row: typeof journalEntries.$inferInsert = {
      id: crypto.randomUUID(),
      date,
      title: input.title ?? '',
      contentMarkdown: input.contentMarkdown ?? '',
      mood: input.mood ?? null,
      gratitudeJson: JSON.stringify(input.gratitude ?? []),
      reflection: input.reflection ?? '',
      memorableMoments: input.memorableMoments ?? '',
      lessonsLearned: input.lessonsLearned ?? '',
      tagsJson: JSON.stringify(input.tags ?? []),
      createdAt: now,
      updatedAt: now,
    };
    await db.insert(journalEntries).values(row);
    return toJournalEntry(row as JournalRow);
  }

  await db
    .update(journalEntries)
    .set({
      title: input.title ?? existing.title,
      contentMarkdown: input.contentMarkdown ?? existing.contentMarkdown,
      mood: input.mood !== undefined ? input.mood : existing.mood,
      gratitudeJson:
        input.gratitude !== undefined ? JSON.stringify(input.gratitude) : existing.gratitudeJson,
      reflection: input.reflection ?? existing.reflection,
      memorableMoments: input.memorableMoments ?? existing.memorableMoments,
      lessonsLearned: input.lessonsLearned ?? existing.lessonsLearned,
      tagsJson: input.tags !== undefined ? JSON.stringify(input.tags) : existing.tagsJson,
      updatedAt: now,
    })
    .where(eq(journalEntries.id, existing.id));

  return (await getJournalByDate(db, date))!;
}

export async function deleteJournalEntry(db: AppDb, date: string): Promise<boolean> {
  const existing = await db
    .select()
    .from(journalEntries)
    .where(eq(journalEntries.date, date))
    .limit(1);
  if (!existing[0]) return false;
  await db.delete(journalEntries).where(eq(journalEntries.id, existing[0].id));
  return true;
}

import { defineStore } from 'pinia';
import { ref } from 'vue';
import type {
  CalendarEvent,
  CreateEventInput,
  CreateHolidayInput,
  EventOccurrence,
  Holiday,
  UpdateEventInput,
  UpdateHolidayInput,
} from '@myplanner/shared';
import { apiClient, extractApiError } from '@/lib/api';

export type CalendarViewMode = 'year' | 'month' | 'week' | 'day';

export const useCalendarStore = defineStore('calendar', () => {
  const events = ref<CalendarEvent[]>([]);
  const occurrences = ref<EventOccurrence[]>([]);
  const holidays = ref<Holiday[]>([]);
  const loadingEvents = ref(false);
  const loadingHolidays = ref(false);
  const lastWindow = ref<{ from: string; to: string }>({
    from: '2027-01-01',
    to: '2027-12-31',
  });

  async function fetchEvents(from: string, to: string) {
    lastWindow.value = { from, to };
    loadingEvents.value = true;
    try {
      const res = await apiClient.api.events.$get({
        query: { from, to },
      });
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Failed to load calendar events'));
      }
      const data = await res.json();
      events.value = data.events;
      occurrences.value = data.occurrences;
    } finally {
      loadingEvents.value = false;
    }
  }

  async function createEvent(input: CreateEventInput): Promise<CalendarEvent> {
    const res = await apiClient.api.events.$post({ json: input });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to create event'));
    }
    const { event } = await res.json();
    await fetchEvents(lastWindow.value.from, lastWindow.value.to);
    return event;
  }

  async function updateEvent(id: string, input: UpdateEventInput): Promise<CalendarEvent> {
    const res = await apiClient.api.events[':id'].$patch({
      param: { id },
      json: input,
    });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to update event'));
    }
    const { event } = await res.json();
    await fetchEvents(lastWindow.value.from, lastWindow.value.to);
    return event;
  }

  async function deleteEvent(id: string): Promise<void> {
    const res = await apiClient.api.events[':id'].$delete({
      param: { id },
    });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to delete event'));
    }
    await fetchEvents(lastWindow.value.from, lastWindow.value.to);
  }

  async function fetchHolidays(year = 2027) {
    loadingHolidays.value = true;
    try {
      const res = await apiClient.api.holidays.$get({
        query: { year: String(year), region: 'all' },
      });
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Failed to load holidays'));
      }
      const data = await res.json();
      holidays.value = data.holidays;
    } finally {
      loadingHolidays.value = false;
    }
  }

  async function addHoliday(input: CreateHolidayInput): Promise<Holiday> {
    const res = await apiClient.api.holidays.$post({ json: input });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to add holiday'));
    }
    const { holiday } = await res.json();
    holidays.value = [...holidays.value, holiday].sort((a, b) => a.date.localeCompare(b.date));
    return holiday;
  }

  async function updateHoliday(id: string, input: UpdateHolidayInput): Promise<Holiday> {
    const res = await apiClient.api.holidays[':id'].$patch({
      param: { id },
      json: input,
    });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to update holiday'));
    }
    const { holiday } = await res.json();
    const idx = holidays.value.findIndex((h) => h.id === id);
    if (idx >= 0) {
      holidays.value[idx] = holiday;
      holidays.value = [...holidays.value].sort((a, b) => a.date.localeCompare(b.date));
    }
    return holiday;
  }

  async function removeHoliday(id: string): Promise<void> {
    const res = await apiClient.api.holidays[':id'].$delete({ param: { id } });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to delete holiday'));
    }
    holidays.value = holidays.value.filter((h) => h.id !== id);
  }

  return {
    events,
    occurrences,
    holidays,
    loadingEvents,
    loadingHolidays,
    lastWindow,
    fetchEvents,
    createEvent,
    updateEvent,
    deleteEvent,
    fetchHolidays,
    addHoliday,
    updateHoliday,
    removeHoliday,
  };
});

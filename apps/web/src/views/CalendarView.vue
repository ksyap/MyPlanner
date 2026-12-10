<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import FullCalendar from '@fullcalendar/vue3';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin, { type DateClickArg } from '@fullcalendar/interaction';
import type { CalendarOptions, DatesSetArg, EventClickArg, EventInput } from '@fullcalendar/core';
import { Flag, Plus, Printer } from 'lucide-vue-next';
import {
  addDaysISO,
  PLANNER_YEAR,
  type CalendarEvent,
  type CreateEventInput,
} from '@myplanner/shared';
import { useCalendarStore, type CalendarViewMode } from '@/stores/calendar.store';
import { useToast } from '@/composables/useToast';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import YearOverview2027 from '@/components/calendar/YearOverview2027.vue';
import EventFormModal from '@/components/calendar/EventFormModal.vue';
import HolidaysPanel from '@/components/calendar/HolidaysPanel.vue';

const router = useRouter();
const store = useCalendarStore();
const toast = useToast();

const activeMode = ref<CalendarViewMode>('month');
const calendarRef = ref<InstanceType<typeof FullCalendar> | null>(null);
const initialCalendarDate = ref<string>('2027-01-01');

const eventModalOpen = ref(false);
const editingEvent = ref<CalendarEvent | null>(null);
const modalDefaultDate = ref<string>('2027-01-01');
const savingEvent = ref(false);
const holidaysOpen = ref(false);

const fullCalendarEvents = computed<EventInput[]>(() => {
  const mappedEvents: EventInput[] = store.occurrences.map((occ) => ({
    id: occ.occurrenceId,
    title: occ.title,
    start: occ.allDay ? occ.startDate : `${occ.startDate}T${occ.startTime ?? '09:00'}:00`,
    end: occ.allDay
      ? addDaysISO(occ.endDate, 1)
      : `${occ.endDate}T${occ.endTime ?? '10:00'}:00`,
    allDay: occ.allDay,
    backgroundColor: occ.color,
    borderColor: occ.color,
    extendedProps: {
      kind: 'event',
      eventId: occ.eventId,
    },
  }));

  const mappedHolidays: EventInput[] = store.holidays
    .filter((h) => h.isObserved)
    .map((h) => ({
      id: `holiday_${h.id}`,
      title: `🇲🇾 ${h.name}`,
      start: h.date,
      end: addDaysISO(h.date, 1),
      allDay: true,
      backgroundColor: '#C27D38',
      borderColor: '#C27D38',
      classNames: ['fc-holiday-pill'],
      extendedProps: {
        kind: 'holiday',
        holidayId: h.id,
      },
    }));

  return [...mappedHolidays, ...mappedEvents];
});

const calendarOptions = computed<CalendarOptions>(() => ({
  plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
  initialView:
    activeMode.value === 'week'
      ? 'timeGridWeek'
      : activeMode.value === 'day'
        ? 'timeGridDay'
        : 'dayGridMonth',
  initialDate: initialCalendarDate.value,
  firstDay: 1,
  height: 'auto',
  nowIndicator: true,
  dayMaxEvents: 3,
  headerToolbar: {
    left: 'prev,next today',
    center: 'title',
    right: '',
  },
  events: fullCalendarEvents.value,
  datesSet(arg: DatesSetArg) {
    const from = arg.startStr.slice(0, 10);
    const to = arg.endStr.slice(0, 10);
    void store.fetchEvents(from, to).catch((err) => {
      toast.error('Could not load events', err instanceof Error ? err.message : undefined);
    });
  },
  dateClick(arg: DateClickArg) {
    editingEvent.value = null;
    modalDefaultDate.value = arg.dateStr.slice(0, 10);
    eventModalOpen.value = true;
  },
  eventClick(arg: EventClickArg) {
    const kind = arg.event.extendedProps?.kind as string | undefined;
    if (kind === 'holiday') {
      holidaysOpen.value = true;
      return;
    }
    const eventId = arg.event.extendedProps?.eventId as string | undefined;
    const found = store.events.find((e) => e.id === eventId) ?? null;
    if (found) {
      editingEvent.value = found;
      eventModalOpen.value = true;
    }
  },
}));

async function switchMode(mode: CalendarViewMode) {
  activeMode.value = mode;
  if (mode === 'year') {
    await store.fetchEvents(`${PLANNER_YEAR}-01-01`, `${PLANNER_YEAR}-12-31`).catch(() => {});
    return;
  }

  const api = calendarRef.value?.getApi();
  if (api) {
    const viewName =
      mode === 'month' ? 'dayGridMonth' : mode === 'week' ? 'timeGridWeek' : 'timeGridDay';
    api.changeView(viewName);
  }
}

function handleSelectMonthFromYear(monthIndex: number) {
  const m = String(monthIndex + 1).padStart(2, '0');
  initialCalendarDate.value = `${PLANNER_YEAR}-${m}-01`;
  activeMode.value = 'month';
}

function handleSelectDateFromYear(isoDate: string) {
  void router.push(`/day/${isoDate}`);
}

function openCreateEvent() {
  editingEvent.value = null;
  modalDefaultDate.value = initialCalendarDate.value;
  eventModalOpen.value = true;
}

async function handleSaveEvent(payload: CreateEventInput, existingId?: string) {
  savingEvent.value = true;
  try {
    if (existingId) {
      await store.updateEvent(existingId, payload);
      toast.success('Event updated');
    } else {
      await store.createEvent(payload);
      toast.success('Event created');
    }
    eventModalOpen.value = false;
  } catch (err) {
    toast.error('Failed to save event', err instanceof Error ? err.message : undefined);
  } finally {
    savingEvent.value = false;
  }
}

async function handleDeleteEvent(id: string) {
  try {
    await store.deleteEvent(id);
    eventModalOpen.value = false;
    toast.push('Event deleted');
  } catch (err) {
    toast.error('Failed to delete event', err instanceof Error ? err.message : undefined);
  }
}

function handlePrint() {
  window.print();
}

onMounted(async () => {
  await Promise.all([
    store.fetchHolidays(PLANNER_YEAR).catch(() => {}),
    store.fetchEvents(`${PLANNER_YEAR}-01-01`, `${PLANNER_YEAR}-12-31`).catch(() => {}),
  ]);
});
</script>

<template>
  <div class="space-y-6">
    <!-- Header & Controls -->
    <header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div class="space-y-1">
        <h2 class="font-editorial text-3xl sm:text-4xl font-medium tracking-tight">
          2027 Calendar
        </h2>
        <p class="text-sm text-muted-foreground">
          Appointments, recurring routines, and Malaysian public holidays (National, KL &amp; Selangor).
        </p>
      </div>

      <div class="no-print flex flex-wrap items-center gap-2">
        <!-- View Switcher -->
        <div class="inline-flex rounded-lg border border-border bg-card p-0.5">
          <Button
            v-for="mode in (['year', 'month', 'week', 'day'] as const)"
            :key="mode"
            type="button"
            size="sm"
            :variant="activeMode === mode ? 'default' : 'ghost'"
            class="h-8 px-3 text-xs capitalize"
            @click="switchMode(mode)"
          >
            {{ mode === 'year' ? '2027 Year' : mode }}
          </Button>
        </div>

        <Button variant="outline" size="sm" type="button" @click="holidaysOpen = true">
          <Flag class="size-3.5 text-warm" />
          <span>Holidays ({{ store.holidays.filter((h) => h.isObserved).length }})</span>
        </Button>

        <Button variant="outline" size="sm" type="button" class="hidden sm:inline-flex" @click="handlePrint">
          <Printer class="size-3.5" />
        </Button>

        <Button size="sm" type="button" @click="openCreateEvent">
          <Plus class="size-3.5" />
          <span>New Event</span>
        </Button>
      </div>
    </header>

    <!-- 2027 Yearly Overview Grid -->
    <YearOverview2027
      v-if="activeMode === 'year'"
      :year="PLANNER_YEAR"
      :occurrences="store.occurrences"
      :holidays="store.holidays"
      @select-month="handleSelectMonthFromYear"
      @select-date="handleSelectDateFromYear"
    />

    <!-- FullCalendar Month / Week / Day View -->
    <Card v-else>
      <CardContent class="p-4 sm:p-6">
        <FullCalendar ref="calendarRef" :options="calendarOptions" />
      </CardContent>
    </Card>

    <EventFormModal
      :open="eventModalOpen"
      :initial-event="editingEvent"
      :default-date="modalDefaultDate"
      :saving="savingEvent"
      @close="eventModalOpen = false"
      @save="handleSaveEvent"
      @delete="handleDeleteEvent"
    />

    <HolidaysPanel :open="holidaysOpen" @close="holidaysOpen = false" />
  </div>
</template>

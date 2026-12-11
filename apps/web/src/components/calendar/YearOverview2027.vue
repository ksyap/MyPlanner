<script setup lang="ts">
import { computed } from 'vue';
import { todayMYT, type EventOccurrence, type Holiday } from '@myplanner/shared';
import { cn } from '@/lib/utils';

const props = defineProps<{
  year?: number;
  occurrences: EventOccurrence[];
  holidays: Holiday[];
}>();

const emit = defineEmits<{
  selectMonth: [monthIndex: number];
  selectDate: [isoDate: string];
}>();

const targetYear = computed(() => props.year ?? 2027);
const today = computed(() => todayMYT());

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const holidayMap = computed(() => {
  const map = new Map<string, Holiday[]>();
  for (const h of props.holidays) {
    if (!h.isObserved) continue;
    const list = map.get(h.date) ?? [];
    list.push(h);
    map.set(h.date, list);
  }
  return map;
});

const eventDateCounts = computed(() => {
  const map = new Map<string, number>();
  for (const occ of props.occurrences) {
    map.set(occ.startDate, (map.get(occ.startDate) ?? 0) + 1);
  }
  return map;
});

interface DayCell {
  isoDate: string | null;
  dayNumber: number | null;
  holidays: Holiday[];
  eventCount: number;
  isToday: boolean;
  isWeekend: boolean;
}

const months = computed(() => {
  return MONTH_NAMES.map((name, monthIndex) => {
    const firstDay = new Date(Date.UTC(targetYear.value, monthIndex, 1));
    // Monday-first offset (0 = Mon .. 6 = Sun)
    const offset = (firstDay.getUTCDay() + 6) % 7;
    const daysInMonth = new Date(Date.UTC(targetYear.value, monthIndex + 1, 0)).getUTCDate();

    const cells: DayCell[] = [];
    for (let i = 0; i < offset; i++) {
      cells.push({
        isoDate: null,
        dayNumber: null,
        holidays: [],
        eventCount: 0,
        isToday: false,
        isWeekend: false,
      });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const mStr = String(monthIndex + 1).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      const isoDate = `${targetYear.value}-${mStr}-${dStr}`;
      const dow = new Date(Date.UTC(targetYear.value, monthIndex, d)).getUTCDay();
      cells.push({
        isoDate,
        dayNumber: d,
        holidays: holidayMap.value.get(isoDate) ?? [],
        eventCount: eventDateCounts.value.get(isoDate) ?? 0,
        isToday: isoDate === today.value,
        isWeekend: dow === 0 || dow === 6,
      });
    }

    const monthHolidays = props.holidays.filter(
      (h) => h.isObserved && h.date.startsWith(`${targetYear.value}-${String(monthIndex + 1).padStart(2, '0')}`),
    );

    return {
      name,
      monthIndex,
      cells,
      monthHolidays,
    };
  });
});
</script>

<template>
  <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
    <section
      v-for="month in months"
      :key="month.name"
      class="print-avoid-break rounded-xl border border-border/80 bg-card p-4 space-y-3"
    >
      <div class="flex items-center justify-between">
        <button
          type="button"
          class="font-editorial text-lg font-medium text-foreground hover:text-primary transition-colors cursor-pointer"
          @click="emit('selectMonth', month.monthIndex)"
        >
          {{ month.name }}
        </button>
        <span class="text-[11px] text-muted-foreground tabular-nums">
          {{ month.monthHolidays.length }} holiday{{ month.monthHolidays.length === 1 ? '' : 's' }}
        </span>
      </div>

      <div class="grid grid-cols-7 gap-1 text-center">
        <span
          v-for="(w, i) in WEEKDAYS"
          :key="`${month.name}-w-${i}`"
          class="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/80 py-0.5"
        >
          {{ w }}
        </span>

        <template v-for="(cell, idx) in month.cells" :key="`${month.name}-c-${idx}`">
          <span v-if="!cell.isoDate" class="h-7" />
          <button
            v-else
            type="button"
            :title="
              [
                cell.isoDate,
                ...cell.holidays.map((h) => `Holiday: ${h.name}`),
                cell.eventCount > 0 ? `${cell.eventCount} event(s)` : '',
              ]
                .filter(Boolean)
                .join(' · ')
            "
            :class="
              cn(
                'relative flex flex-col items-center justify-center h-7 rounded-md text-xs tabular-nums transition-colors cursor-pointer',
                cell.isToday
                  ? 'bg-primary text-primary-foreground font-semibold'
                  : cell.holidays.length > 0
                    ? 'bg-warm/18 text-warm font-semibold hover:bg-warm/28'
                    : cell.isWeekend
                      ? 'text-muted-foreground/80 hover:bg-accent'
                      : 'text-foreground hover:bg-accent',
              )
            "
            @click="emit('selectDate', cell.isoDate)"
          >
            <span>{{ cell.dayNumber }}</span>
            <span
              v-if="cell.eventCount > 0"
              :class="
                cn(
                  'size-1 rounded-full absolute bottom-0.5',
                  cell.isToday ? 'bg-primary-foreground' : 'bg-primary',
                )
              "
            />
          </button>
        </template>
      </div>

      <div
        v-if="month.monthHolidays.length > 0"
        class="pt-2 border-t border-border/60 space-y-1"
      >
        <p
          v-for="h in month.monthHolidays"
          :key="h.id"
          class="flex items-center justify-between gap-2 text-[11px] text-muted-foreground"
        >
          <span class="truncate">{{ h.name }}</span>
          <span class="shrink-0 text-warm tabular-nums">{{ h.date.slice(8, 10) }}</span>
        </p>
      </div>
    </section>
  </div>
</template>

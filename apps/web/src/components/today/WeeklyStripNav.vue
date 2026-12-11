<script setup lang="ts">
import { computed } from 'vue';
import { CalendarCheck2, ChevronLeft, ChevronRight } from 'lucide-vue-next';
import { addDaysISO, formatDisplayDate, getWeekDatesISO, todayMYT } from '@myplanner/shared';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const props = defineProps<{
  selectedDate: string;
}>();

const emit = defineEmits<{
  selectDate: [date: string];
}>();

const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

const todayDate = computed(() => todayMYT());
const isViewingToday = computed(() => props.selectedDate === todayDate.value);
const weekDates = computed(() => getWeekDatesISO(props.selectedDate));

const weekRangeLabel = computed(() => {
  const start = weekDates.value[0];
  const end = weekDates.value[6];
  if (!start || !end) return '';
  const startMonth = formatDisplayDate(start, { month: 'short', year: 'numeric' });
  const endMonth = formatDisplayDate(end, { month: 'short', year: 'numeric' });
  if (startMonth === endMonth) return startMonth;
  return `${formatDisplayDate(start, { month: 'short' })} – ${endMonth}`;
});

function dayNumber(isoDate: string): string {
  return String(Number(isoDate.slice(8, 10)));
}

function shiftWeek(days: -7 | 7) {
  emit('selectDate', addDaysISO(props.selectedDate, days));
}

function jumpToToday() {
  emit('selectDate', todayDate.value);
}
</script>

<template>
  <section
    aria-label="Weekly date navigation"
    class="no-print rounded-2xl border border-border/80 bg-card p-3 sm:p-4 space-y-3"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <span class="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Week of
        </span>
        <span class="font-editorial text-sm sm:text-base font-medium text-foreground">
          {{ weekRangeLabel }}
        </span>
      </div>

      <div class="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="icon-sm"
          type="button"
          aria-label="Previous week"
          class="size-8"
          @click="shiftWeek(-7)"
        >
          <ChevronLeft class="size-4" />
        </Button>

        <Button
          :variant="isViewingToday ? 'secondary' : 'default'"
          size="sm"
          type="button"
          class="h-8 text-xs px-3"
          :disabled="isViewingToday"
          @click="jumpToToday"
        >
          <CalendarCheck2 class="size-3.5" />
          <span>Jump to Today</span>
        </Button>

        <Button
          variant="outline"
          size="icon-sm"
          type="button"
          aria-label="Next week"
          class="size-8"
          @click="shiftWeek(7)"
        >
          <ChevronRight class="size-4" />
        </Button>
      </div>
    </div>

    <div class="grid grid-cols-7 gap-1.5 sm:gap-2">
      <button
        v-for="(isoDate, idx) in weekDates"
        :key="isoDate"
        type="button"
        :aria-pressed="isoDate === selectedDate"
        :aria-label="`${WEEKDAY_SHORT[idx]} ${dayNumber(isoDate)} (${isoDate})`"
        :class="
          cn(
            'relative flex flex-col items-center justify-center gap-0.5 rounded-xl border py-2 px-1 sm:py-2.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
            isoDate === selectedDate
              ? 'border-primary bg-primary text-primary-foreground shadow-xs'
              : isoDate === todayDate
                ? 'border-primary/45 bg-primary/8 text-foreground hover:bg-primary/14'
                : 'border-border/70 bg-background/60 text-foreground hover:bg-accent/70 hover:border-border',
          )
        "
        @click="emit('selectDate', isoDate)"
      >
        <span
          :class="
            cn(
              'text-[10px] sm:text-[11px] font-medium uppercase tracking-wider',
              isoDate === selectedDate ? 'text-primary-foreground/85' : 'text-muted-foreground',
            )
          "
        >
          {{ WEEKDAY_SHORT[idx] }}
        </span>
        <span class="text-sm sm:text-base font-semibold tabular-nums leading-tight">
          {{ dayNumber(isoDate) }}
        </span>
        <span
          v-if="isoDate === todayDate"
          :class="
            cn(
              'size-1.5 rounded-full mt-0.5',
              isoDate === selectedDate ? 'bg-primary-foreground' : 'bg-primary',
            )
          "
          aria-hidden="true"
        />
        <span v-else class="size-1.5 mt-0.5" aria-hidden="true" />
      </button>
    </div>
  </section>
</template>

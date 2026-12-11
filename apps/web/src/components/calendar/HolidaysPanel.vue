<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { Flag, Pencil, Plus, Trash2, X } from 'lucide-vue-next';
import type { Holiday, HolidayRegion } from '@myplanner/shared';
import { useCalendarStore } from '@/stores/calendar.store';
import { useToast } from '@/composables/useToast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import ConfirmDialog from '@/components/shared/ConfirmDialog.vue';
import { cn } from '@/lib/utils';

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  close: [];
}>();

const store = useCalendarStore();
const toast = useToast();

const regionFilter = ref<'all' | HolidayRegion>('all');
const showAddForm = ref(false);
const editingId = ref<string | null>(null);
const deletingHoliday = ref<Holiday | null>(null);
const saving = ref(false);

const form = reactive({
  date: '2027-01-01',
  name: '',
  region: 'custom' as HolidayRegion,
  isReplacement: false,
  notes: '',
});

const filteredHolidays = computed(() => {
  return store.holidays.filter((h) => {
    if (regionFilter.value === 'all') return true;
    return h.region === regionFilter.value;
  });
});

function startCreate() {
  editingId.value = null;
  form.date = '2027-01-01';
  form.name = '';
  form.region = 'custom';
  form.isReplacement = false;
  form.notes = '';
  showAddForm.value = true;
}

function startEdit(holiday: Holiday) {
  editingId.value = holiday.id;
  form.date = holiday.date;
  form.name = holiday.name;
  form.region = holiday.region;
  form.isReplacement = holiday.isReplacement;
  form.notes = holiday.notes ?? '';
  showAddForm.value = true;
}

async function handleSave() {
  if (!form.name.trim()) return;
  saving.value = true;
  try {
    if (editingId.value) {
      await store.updateHoliday(editingId.value, {
        date: form.date,
        name: form.name.trim(),
        region: form.region,
        isReplacement: form.isReplacement,
        notes: form.notes.trim() || null,
      });
      toast.success('Holiday updated');
    } else {
      await store.addHoliday({
        date: form.date,
        name: form.name.trim(),
        region: form.region,
        isReplacement: form.isReplacement,
        isObserved: true,
        notes: form.notes.trim() || null,
      });
      toast.success('Holiday added');
    }
    showAddForm.value = false;
    editingId.value = null;
  } catch (err) {
    toast.error('Could not save holiday', err instanceof Error ? err.message : undefined);
  } finally {
    saving.value = false;
  }
}

async function toggleObserved(holiday: Holiday) {
  try {
    await store.updateHoliday(holiday.id, { isObserved: !holiday.isObserved });
  } catch (err) {
    toast.error('Update failed', err instanceof Error ? err.message : undefined);
  }
}

async function confirmDelete() {
  if (!deletingHoliday.value) return;
  const id = deletingHoliday.value.id;
  deletingHoliday.value = null;
  try {
    await store.removeHoliday(id);
    toast.push('Holiday removed');
  } catch (err) {
    toast.error('Delete failed', err instanceof Error ? err.message : undefined);
  }
}

function regionLabel(region: HolidayRegion): string {
  if (region === 'kl') return 'KL';
  if (region === 'selangor') return 'Selangor';
  if (region === 'national') return 'National';
  return 'Custom';
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="props.open"
      role="dialog"
      aria-modal="true"
      class="no-print fixed inset-0 z-50 flex justify-end bg-foreground/25 backdrop-blur-[2px]"
      @click.self="emit('close')"
    >
      <div class="w-full max-w-lg h-full bg-card border-l border-border shadow-2xl flex flex-col">
        <div class="flex items-center justify-between px-5 py-4 border-b border-border">
          <div class="space-y-0.5">
            <h3 class="font-editorial text-xl font-medium flex items-center gap-2">
              <Flag class="size-4 text-warm" />
              <span>2027 Malaysian Holidays</span>
            </h3>
            <p class="text-xs text-muted-foreground">
              Toggle visibility, adjust lunar dates, or add custom days off.
            </p>
          </div>
          <Button variant="ghost" size="icon-sm" type="button" aria-label="Close panel" @click="emit('close')">
            <X class="size-4" />
          </Button>
        </div>

        <div class="px-5 py-3 border-b border-border/70 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-1 flex-wrap">
            <Button
              v-for="r in (['all', 'national', 'kl', 'selangor', 'custom'] as const)"
              :key="r"
              size="sm"
              type="button"
              :variant="regionFilter === r ? 'default' : 'ghost'"
              class="h-7 px-2.5 text-xs capitalize"
              @click="regionFilter = r"
            >
              {{ r === 'kl' ? 'KL' : r }}
            </Button>
          </div>

          <Button size="sm" variant="outline" type="button" class="h-7 text-xs" @click="startCreate">
            <Plus class="size-3.5" />
            <span>Add</span>
          </Button>
        </div>

        <div class="flex-1 overflow-y-auto p-5 space-y-4">
          <form
            v-if="showAddForm"
            class="rounded-xl border border-border bg-muted/40 p-4 space-y-3"
            @submit.prevent="handleSave"
          >
            <p class="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {{ editingId ? 'Edit Holiday' : 'Add Custom Holiday' }}
            </p>
            <div class="grid grid-cols-2 gap-2.5">
              <div class="space-y-1">
                <Label for="hol-date">Date</Label>
                <Input id="hol-date" v-model="form.date" type="date" class="text-xs tabular-nums" required />
              </div>
              <div class="space-y-1">
                <Label for="hol-region">Region</Label>
                <select
                  id="hol-region"
                  v-model="form.region"
                  class="flex h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs"
                >
                  <option value="national">National</option>
                  <option value="kl">Kuala Lumpur</option>
                  <option value="selangor">Selangor</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
            </div>

            <div class="space-y-1">
              <Label for="hol-name">Holiday Name</Label>
              <Input id="hol-name" v-model="form.name" type="text" placeholder="e.g. Company Retreat" required />
            </div>

            <div class="space-y-1">
              <Label for="hol-notes">Notes (optional)</Label>
              <Input id="hol-notes" v-model="form.notes" type="text" placeholder="Optional note…" />
            </div>

            <div class="flex items-center justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" @click="showAddForm = false">Cancel</Button>
              <Button type="submit" size="sm" :disabled="saving">
                {{ saving ? 'Saving…' : 'Save Holiday' }}
              </Button>
            </div>
          </form>

          <div class="divide-y divide-border/70 border border-border/80 rounded-xl overflow-hidden">
            <div
              v-for="holiday in filteredHolidays"
              :key="holiday.id"
              :class="
                cn(
                  'flex items-start justify-between gap-3 px-3.5 py-3 transition-colors',
                  !holiday.isObserved && 'opacity-55 bg-muted/30',
                )
              "
            >
              <div class="min-w-0 space-y-1">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="text-xs font-medium text-warm tabular-nums">{{ holiday.date }}</span>
                  <Badge variant="outline" class="text-[10px] py-0 px-1.5">
                    {{ regionLabel(holiday.region) }}
                  </Badge>
                  <Badge v-if="holiday.isReplacement" variant="secondary" class="text-[10px] py-0 px-1.5">
                    Replacement
                  </Badge>
                </div>
                <p class="text-sm font-medium leading-snug">{{ holiday.name }}</p>
                <p v-if="holiday.notes" class="text-xs text-muted-foreground">{{ holiday.notes }}</p>
              </div>

              <div class="flex items-center gap-1 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  :variant="holiday.isObserved ? 'secondary' : 'outline'"
                  class="h-7 px-2 text-[11px]"
                  @click="toggleObserved(holiday)"
                >
                  {{ holiday.isObserved ? 'Shown' : 'Hidden' }}
                </Button>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  aria-label="Edit holiday"
                  @click="startEdit(holiday)"
                >
                  <Pencil class="size-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  aria-label="Delete holiday"
                  class="text-muted-foreground hover:text-destructive"
                  @click="deletingHoliday = holiday"
                >
                  <Trash2 class="size-3.5" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <ConfirmDialog
      :open="Boolean(deletingHoliday)"
      title="Delete holiday?"
      :description="deletingHoliday ? `Remove '${deletingHoliday.name}' (${deletingHoliday.date})?` : undefined"
      confirm-label="Delete"
      @cancel="deletingHoliday = null"
      @confirm="confirmDelete"
    />
  </Teleport>
</template>

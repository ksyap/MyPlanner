<script setup lang="ts">
import { ref } from 'vue';
import { Check, Pencil } from 'lucide-vue-next';
import {
  formatMYR,
  parseMYRInput,
  senToRm,
  type CategoryFinanceBreakdown,
} from '@myplanner/shared';
import { useFinanceStore } from '@/stores/finance.store';
import { useToast } from '@/composables/useToast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const props = defineProps<{
  month: string;
  breakdown: CategoryFinanceBreakdown[];
}>();

const store = useFinanceStore();
const toast = useToast();

const editingCategoryId = ref<string | null>(null);
const budgetInput = ref('');
const savingId = ref<string | null>(null);

function startEdit(row: CategoryFinanceBreakdown) {
  editingCategoryId.value = row.categoryId;
  budgetInput.value = row.budgetLimitSen > 0 ? senToRm(row.budgetLimitSen).toFixed(2) : '';
}

async function saveBudget(categoryId: string) {
  const raw = budgetInput.value.trim();
  const parsedSen = raw === '' ? 0 : parseMYRInput(raw);
  if (parsedSen === null || parsedSen < 0) {
    toast.error('Invalid RM amount', 'Enter a non-negative amount like 500 or 450.50');
    return;
  }

  savingId.value = categoryId;
  try {
    await store.setBudget(categoryId, parsedSen);
    editingCategoryId.value = null;
    toast.success(parsedSen === 0 ? 'Budget cleared' : 'Monthly budget updated');
  } catch (err) {
    toast.error('Could not save budget', err instanceof Error ? err.message : undefined);
  } finally {
    savingId.value = null;
  }
}
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle class="text-base">Monthly Category Budgets ({{ props.month }})</CardTitle>
      <CardDescription>
        Set calm spending guardrails per category in MYR. Set RM 0 or leave blank to remove a cap.
      </CardDescription>
    </CardHeader>
    <CardContent class="space-y-4">
      <div
        v-for="row in props.breakdown"
        :key="row.categoryId"
        class="rounded-xl border border-border/80 bg-background/50 p-3.5 space-y-2"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span
              class="size-2.5 rounded-full shrink-0"
              :style="{ backgroundColor: row.categoryColor }"
            />
            <span class="text-sm font-medium truncate">{{ row.categoryName }}</span>
            <Badge
              v-if="row.budgetLimitSen > 0 && row.spentSen > row.budgetLimitSen"
              variant="destructive"
              class="text-[10px] py-0 px-1.5"
            >
              Over Budget
            </Badge>
          </div>

          <div class="flex items-center gap-2">
            <form
              v-if="editingCategoryId === row.categoryId"
              class="flex items-center gap-1.5"
              @submit.prevent="saveBudget(row.categoryId)"
            >
              <span class="text-xs font-medium text-muted-foreground">RM</span>
              <Input
                v-model="budgetInput"
                type="text"
                inputmode="decimal"
                placeholder="500.00"
                class="h-7 w-24 tabular-nums text-xs"
              />
              <Button
                type="submit"
                size="icon-sm"
                class="size-7"
                :disabled="savingId === row.categoryId"
                aria-label="Save budget"
              >
                <Check class="size-3.5" />
              </Button>
            </form>

            <template v-else>
              <span class="text-xs tabular-nums">
                <span class="font-medium text-foreground">{{ formatMYR(row.spentSen) }}</span>
                <span class="text-muted-foreground">
                  / {{ row.budgetLimitSen > 0 ? formatMYR(row.budgetLimitSen) : 'No cap' }}
                </span>
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                type="button"
                aria-label="Edit category budget"
                class="size-7 text-muted-foreground hover:text-foreground"
                @click="startEdit(row)"
              >
                <Pencil class="size-3" />
              </Button>
            </template>
          </div>
        </div>

        <div v-if="row.budgetLimitSen > 0" class="space-y-1">
          <div class="h-1.5 rounded-full bg-secondary overflow-hidden">
            <div
              :class="
                cn(
                  'h-full rounded-full transition-all duration-300',
                  row.utilizationPercent > 100
                    ? 'bg-destructive'
                    : row.utilizationPercent >= 80
                      ? 'bg-warm'
                      : 'bg-primary',
                )
              "
              :style="{ width: `${Math.min(100, row.utilizationPercent)}%` }"
            />
          </div>
          <div class="flex justify-between text-[11px] text-muted-foreground">
            <span class="tabular-nums">{{ row.utilizationPercent }}% used</span>
            <span class="tabular-nums">
              {{
                row.budgetLimitSen >= row.spentSen
                  ? `${formatMYR(row.budgetLimitSen - row.spentSen)} remaining`
                  : `${formatMYR(row.spentSen - row.budgetLimitSen)} over`
              }}
            </span>
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
</template>

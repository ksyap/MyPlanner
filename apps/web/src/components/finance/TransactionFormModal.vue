<script setup lang="ts">
import { reactive, ref, watch } from 'vue';
import { Trash2, X } from 'lucide-vue-next';
import {
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  parseMYRInput,
  senToRm,
  type Expense,
  type ExpenseCategory,
  type Income,
} from '@myplanner/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import ConfirmDialog from '@/components/shared/ConfirmDialog.vue';

const props = defineProps<{
  open: boolean;
  mode: 'expense' | 'income';
  categories: ExpenseCategory[];
  defaultDate: string;
  initialExpense?: Expense | null;
  initialIncome?: Income | null;
  saving?: boolean;
}>();

const emit = defineEmits<{
  close: [];
  saveExpense: [
    payload: {
      date: string;
      categoryId: string;
      description: string;
      amountSen: number;
      paymentMethod: string;
      notes: string | null;
    },
    existingId?: string,
  ];
  saveIncome: [
    payload: {
      date: string;
      source: string;
      category: string;
      amountSen: number;
      notes: string | null;
    },
    existingId?: string,
  ];
  deleteExpense: [id: string];
  deleteIncome: [id: string];
}>();

const confirmDeleteOpen = ref(false);
const errorMessage = ref('');

const form = reactive({
  date: '',
  amountRm: '',
  descriptionOrSource: '',
  categoryId: '',
  incomeCategory: 'Salary',
  paymentMethod: 'Card',
  notes: '',
});

watch(
  () => [props.open, props.mode, props.initialExpense, props.initialIncome, props.defaultDate] as const,
  ([isOpen, mode, exp, inc, defDate]) => {
    if (!isOpen) return;
    errorMessage.value = '';
    const activeCats = props.categories.filter((c) => !c.isArchived);

    if (mode === 'expense' && exp) {
      form.date = exp.date;
      form.amountRm = senToRm(exp.amountSen).toFixed(2);
      form.descriptionOrSource = exp.description;
      form.categoryId = exp.categoryId;
      form.paymentMethod = exp.paymentMethod;
      form.notes = exp.notes ?? '';
    } else if (mode === 'income' && inc) {
      form.date = inc.date;
      form.amountRm = senToRm(inc.amountSen).toFixed(2);
      form.descriptionOrSource = inc.source;
      form.incomeCategory = inc.category;
      form.notes = inc.notes ?? '';
    } else {
      form.date = defDate;
      form.amountRm = '';
      form.descriptionOrSource = '';
      form.categoryId = activeCats[0]?.id ?? '';
      form.incomeCategory = 'Salary';
      form.paymentMethod = 'Card';
      form.notes = '';
    }
  },
  { immediate: true },
);

function handleSubmit() {
  errorMessage.value = '';
  const sen = parseMYRInput(form.amountRm);
  if (sen === null || sen <= 0) {
    errorMessage.value = 'Enter a valid positive MYR amount (e.g. 24.50).';
    return;
  }
  if (!form.descriptionOrSource.trim()) {
    errorMessage.value = props.mode === 'expense' ? 'Description is required.' : 'Income source is required.';
    return;
  }

  if (props.mode === 'expense') {
    if (!form.categoryId) {
      errorMessage.value = 'Please select a category.';
      return;
    }
    emit(
      'saveExpense',
      {
        date: form.date,
        categoryId: form.categoryId,
        description: form.descriptionOrSource.trim(),
        amountSen: sen,
        paymentMethod: form.paymentMethod,
        notes: form.notes.trim() || null,
      },
      props.initialExpense?.id,
    );
  } else {
    emit(
      'saveIncome',
      {
        date: form.date,
        source: form.descriptionOrSource.trim(),
        category: form.incomeCategory,
        amountSen: sen,
        notes: form.notes.trim() || null,
      },
      props.initialIncome?.id,
    );
  }
}

function handleConfirmedDelete() {
  confirmDeleteOpen.value = false;
  if (props.mode === 'expense' && props.initialExpense) {
    emit('deleteExpense', props.initialExpense.id);
  } else if (props.mode === 'income' && props.initialIncome) {
    emit('deleteIncome', props.initialIncome.id);
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="props.open"
      role="dialog"
      aria-modal="true"
      class="no-print fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 backdrop-blur-[2px] p-4"
      @click.self="emit('close')"
    >
      <div class="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="font-editorial text-2xl font-medium">
            {{
              props.mode === 'expense'
                ? props.initialExpense
                  ? 'Edit Expense'
                  : 'Record Expense'
                : props.initialIncome
                  ? 'Edit Income'
                  : 'Record Income'
            }}
          </h3>
          <button
            type="button"
            aria-label="Close modal"
            class="text-muted-foreground hover:text-foreground cursor-pointer"
            @click="emit('close')"
          >
            <X class="size-4" />
          </button>
        </div>

        <form class="space-y-3.5" @submit.prevent="handleSubmit">
          <div class="grid grid-cols-2 gap-3">
            <div class="space-y-1">
              <Label for="tx-amount">Amount (RM)</Label>
              <Input
                id="tx-amount"
                v-model="form.amountRm"
                type="text"
                inputmode="decimal"
                placeholder="0.00"
                class="tabular-nums"
                required
              />
            </div>
            <div class="space-y-1">
              <Label for="tx-date">Date</Label>
              <Input id="tx-date" v-model="form.date" type="date" class="text-xs tabular-nums" required />
            </div>
          </div>

          <div class="space-y-1">
            <Label for="tx-desc">
              {{ props.mode === 'expense' ? 'Description' : 'Income Source' }}
            </Label>
            <Input
              id="tx-desc"
              v-model="form.descriptionOrSource"
              type="text"
              :placeholder="
                props.mode === 'expense'
                  ? 'e.g. Jaya Grocer weekly groceries'
                  : 'e.g. Monthly Salary, Freelance Sprint'
              "
              required
            />
          </div>

          <div v-if="props.mode === 'expense'" class="grid grid-cols-2 gap-3">
            <div class="space-y-1">
              <Label for="tx-cat">Category</Label>
              <select
                id="tx-cat"
                v-model="form.categoryId"
                class="flex h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
                required
              >
                <option
                  v-for="cat in props.categories.filter((c) => !c.isArchived || c.id === form.categoryId)"
                  :key="cat.id"
                  :value="cat.id"
                >
                  {{ cat.name }}
                </option>
              </select>
            </div>
            <div class="space-y-1">
              <Label for="tx-method">Payment Method</Label>
              <select
                id="tx-method"
                v-model="form.paymentMethod"
                class="flex h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
              >
                <option v-for="m in PAYMENT_METHODS" :key="m" :value="m">{{ m }}</option>
              </select>
            </div>
          </div>

          <div v-else class="space-y-1">
            <Label for="tx-inc-cat">Income Category</Label>
            <select
              id="tx-inc-cat"
              v-model="form.incomeCategory"
              class="flex h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
            >
              <option v-for="c in INCOME_CATEGORIES" :key="c" :value="c">{{ c }}</option>
            </select>
          </div>

          <div class="space-y-1">
            <Label for="tx-notes">Notes (optional)</Label>
            <Textarea
              id="tx-notes"
              v-model="form.notes"
              placeholder="Receipt reference or context…"
              class="min-h-[60px]"
            />
          </div>

          <p
            v-if="errorMessage"
            role="alert"
            class="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {{ errorMessage }}
          </p>

          <div class="flex items-center justify-between pt-2">
            <Button
              v-if="(props.mode === 'expense' && props.initialExpense) || (props.mode === 'income' && props.initialIncome)"
              type="button"
              variant="ghost"
              size="sm"
              class="text-destructive hover:text-destructive hover:bg-destructive/10"
              @click="confirmDeleteOpen = true"
            >
              <Trash2 class="size-3.5" />
              <span>Delete</span>
            </Button>
            <span v-else />

            <div class="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" @click="emit('close')">Cancel</Button>
              <Button type="submit" size="sm" :disabled="props.saving">
                {{ props.saving ? 'Saving…' : 'Save' }}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>

    <ConfirmDialog
      :open="confirmDeleteOpen"
      :title="props.mode === 'expense' ? 'Delete expense?' : 'Delete income?'"
      description="This transaction will be permanently removed from your monthly finance summary."
      confirm-label="Delete"
      @cancel="confirmDeleteOpen = false"
      @confirm="handleConfirmedDelete"
    />
  </Teleport>
</template>

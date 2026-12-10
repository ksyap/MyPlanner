<script setup lang="ts">
import { reactive, ref } from 'vue';
import { Archive, Plus, Trash2, X } from 'lucide-vue-next';
import { HABIT_COLORS, type ExpenseCategory } from '@myplanner/shared';
import { useFinanceStore } from '@/stores/finance.store';
import { useToast } from '@/composables/useToast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const props = defineProps<{
  open: boolean;
  categories: ExpenseCategory[];
}>();

const emit = defineEmits<{
  close: [];
}>();

const store = useFinanceStore();
const toast = useToast();
const creating = ref(false);

const newCat = reactive({
  name: '',
  color: '#2E5E4E',
});

async function handleCreate() {
  if (!newCat.name.trim()) return;
  creating.value = true;
  try {
    await store.createCategory({ name: newCat.name.trim(), color: newCat.color, icon: 'tag' });
    newCat.name = '';
    toast.success('Category added');
  } catch (err) {
    toast.error('Could not add category', err instanceof Error ? err.message : undefined);
  } finally {
    creating.value = false;
  }
}

async function toggleArchive(cat: ExpenseCategory) {
  try {
    await store.updateCategory(cat.id, { isArchived: !cat.isArchived });
    toast.push(cat.isArchived ? 'Category restored' : 'Category archived');
  } catch (err) {
    toast.error('Update failed', err instanceof Error ? err.message : undefined);
  }
}

async function handleDelete(cat: ExpenseCategory) {
  try {
    await store.deleteCategory(cat.id);
    toast.push('Category deleted');
  } catch (err) {
    toast.error('Cannot delete category', err instanceof Error ? err.message : undefined);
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
      <div class="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4 max-h-[85vh] flex flex-col">
        <div class="flex items-center justify-between">
          <h3 class="font-editorial text-2xl font-medium">Expense Categories</h3>
          <button
            type="button"
            aria-label="Close modal"
            class="text-muted-foreground hover:text-foreground cursor-pointer"
            @click="emit('close')"
          >
            <X class="size-4" />
          </button>
        </div>

        <form class="space-y-3 rounded-xl border border-border/80 bg-muted/35 p-3.5" @submit.prevent="handleCreate">
          <Label for="new-cat-name">Add Custom Category</Label>
          <div class="flex items-center gap-2">
            <Input
              id="new-cat-name"
              v-model="newCat.name"
              type="text"
              placeholder="e.g. Pets, Travel, Zakat / Charity"
              class="h-8 text-xs"
            />
            <Button type="submit" size="sm" class="h-8" :disabled="creating || !newCat.name.trim()">
              <Plus class="size-3.5" />
              <span>Add</span>
            </Button>
          </div>
          <div class="flex items-center gap-1.5">
            <button
              v-for="swatch in HABIT_COLORS"
              :key="swatch"
              type="button"
              class="size-5 rounded-full cursor-pointer"
              :class="newCat.color === swatch ? 'ring-2 ring-offset-2 ring-foreground' : 'opacity-80'"
              :style="{ backgroundColor: swatch }"
              @click="newCat.color = swatch"
            />
          </div>
        </form>

        <div class="flex-1 overflow-y-auto divide-y divide-border/70 border border-border/80 rounded-xl">
          <div
            v-for="cat in props.categories"
            :key="cat.id"
            class="flex items-center justify-between gap-2 px-3 py-2.5 text-sm"
            :class="{ 'opacity-55': cat.isArchived }"
          >
            <div class="flex items-center gap-2 min-w-0">
              <span class="size-2.5 rounded-full shrink-0" :style="{ backgroundColor: cat.color }" />
              <span class="truncate font-medium">{{ cat.name }}</span>
              <Badge v-if="cat.isArchived" variant="outline" class="text-[10px] py-0">Archived</Badge>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                :title="cat.isArchived ? 'Restore category' : 'Archive category'"
                @click="toggleArchive(cat)"
              >
                <Archive class="size-3.5 text-muted-foreground" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                title="Delete category"
                class="text-muted-foreground hover:text-destructive"
                @click="handleDelete(cat)"
              >
                <Trash2 class="size-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

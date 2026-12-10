<script setup lang="ts">
import { AlertTriangle, X } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';

const props = withDefaults(
  defineProps<{
    open: boolean;
    title: string;
    description?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    destructive?: boolean;
    loading?: boolean;
  }>(),
  {
    confirmLabel: 'Confirm',
    cancelLabel: 'Cancel',
    destructive: true,
    loading: false,
  },
);

const emit = defineEmits<{
  confirm: [];
  cancel: [];
}>();
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="props.open"
        role="dialog"
        aria-modal="true"
        class="no-print fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 backdrop-blur-[2px] p-4"
        @click.self="emit('cancel')"
      >
        <div
          class="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-start gap-3">
              <span
                v-if="props.destructive"
                class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-destructive/12 text-destructive"
              >
                <AlertTriangle class="size-4" />
              </span>
              <div class="space-y-1">
                <h3 class="text-base font-semibold leading-snug text-foreground">
                  {{ props.title }}
                </h3>
                <p v-if="props.description" class="text-sm text-muted-foreground">
                  {{ props.description }}
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close dialog"
              class="text-muted-foreground hover:text-foreground cursor-pointer"
              @click="emit('cancel')"
            >
              <X class="size-4" />
            </button>
          </div>

          <div class="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              :disabled="props.loading"
              @click="emit('cancel')"
            >
              {{ props.cancelLabel }}
            </Button>
            <Button
              type="button"
              :variant="props.destructive ? 'destructive' : 'default'"
              size="sm"
              :disabled="props.loading"
              @click="emit('confirm')"
            >
              {{ props.loading ? 'Working…' : props.confirmLabel }}
            </Button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

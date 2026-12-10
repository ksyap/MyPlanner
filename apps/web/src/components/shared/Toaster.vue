<script setup lang="ts">
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-vue-next';
import { useToast } from '@/composables/useToast';
import { cn } from '@/lib/utils';

const { toasts, dismiss } = useToast();
</script>

<template>
  <div
    aria-live="polite"
    class="no-print fixed bottom-20 lg:bottom-5 right-4 z-[60] flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
  >
    <TransitionGroup
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-2 opacity-0"
      enter-to-class="translate-y-0 opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0 translate-x-2"
    >
      <div
        v-for="toast in toasts"
        :key="toast.id"
        :class="
          cn(
            'pointer-events-auto flex items-start gap-2.5 rounded-xl border bg-card p-3.5 shadow-lg text-sm',
            toast.variant === 'error'
              ? 'border-destructive/40'
              : toast.variant === 'success'
                ? 'border-primary/40'
                : 'border-border',
          )
        "
      >
        <CheckCircle2
          v-if="toast.variant === 'success'"
          class="size-4 text-primary shrink-0 mt-0.5"
        />
        <AlertCircle
          v-else-if="toast.variant === 'error'"
          class="size-4 text-destructive shrink-0 mt-0.5"
        />
        <Info v-else class="size-4 text-muted-foreground shrink-0 mt-0.5" />

        <div class="flex-1 min-w-0">
          <p class="font-medium text-foreground leading-snug">{{ toast.title }}</p>
          <p v-if="toast.description" class="text-xs text-muted-foreground mt-0.5">
            {{ toast.description }}
          </p>
        </div>

        <button
          type="button"
          aria-label="Dismiss notification"
          class="text-muted-foreground hover:text-foreground cursor-pointer"
          @click="dismiss(toast.id)"
        >
          <X class="size-3.5" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

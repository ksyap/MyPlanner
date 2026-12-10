<script setup lang="ts">
import type { HTMLAttributes } from 'vue';
import { cn } from '@/lib/utils';

const props = defineProps<{ class?: HTMLAttributes['class'] }>();
</script>

<template>
  <div
    :class="
      cn(
        'rounded-xl border border-border/80 bg-card text-card-foreground shadow-[0_1px_2px_rgba(28,27,25,0.03)] dark:shadow-none transition-colors',
        props.class,
      )
    "
  >
    <slot />
  </div>
</template>

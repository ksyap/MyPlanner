<script setup lang="ts">
import type { HTMLAttributes } from 'vue';
import { cn } from '@/lib/utils';

const props = defineProps<{
  for?: string;
  class?: HTMLAttributes['class'];
}>();
</script>

<template>
  <label
    :for="props.for"
    :class="cn('text-sm font-medium leading-none text-foreground/90 peer-disabled:opacity-70', props.class)"
  >
    <slot />
  </label>
</template>

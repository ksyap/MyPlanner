<script setup lang="ts">
import type { Component } from 'vue';

const props = defineProps<{
  icon?: Component;
  title: string;
  description?: string;
}>();
</script>

<template>
  <div
    class="flex flex-col items-center justify-center text-center rounded-xl border border-dashed border-border/90 bg-muted/30 px-5 py-8 gap-2"
  >
    <span
      v-if="props.icon"
      class="flex size-10 items-center justify-center rounded-full bg-secondary text-muted-foreground mb-1"
    >
      <component :is="props.icon" class="size-5" />
    </span>
    <p class="text-sm font-medium text-foreground">{{ props.title }}</p>
    <p v-if="props.description" class="text-xs text-muted-foreground max-w-xs">
      {{ props.description }}
    </p>
    <div v-if="$slots.action" class="pt-2">
      <slot name="action" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { Button } from '@/components/ui/button';
import MonthlyReviewPanel from '@/components/reviews/MonthlyReviewPanel.vue';
import YearInReviewPanel from '@/components/reviews/YearInReviewPanel.vue';

const activeTab = ref<'monthly' | 'yearly'>('monthly');
</script>

<template>
  <div class="space-y-6">
    <header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div class="space-y-1">
        <h2 class="font-editorial text-3xl sm:text-4xl font-medium tracking-tight">
          Monthly &amp; Yearly Reviews
        </h2>
        <p class="text-sm text-muted-foreground">
          Pause each month to review wins, lessons, and numbers—and see your full 2027 story take shape.
        </p>
      </div>

      <div class="no-print inline-flex rounded-lg border border-border bg-card p-0.5 self-start sm:self-auto">
        <Button
          type="button"
          size="sm"
          :variant="activeTab === 'monthly' ? 'default' : 'ghost'"
          class="h-8 px-3 text-xs"
          @click="activeTab = 'monthly'"
        >
          Monthly (Jan–Dec)
        </Button>
        <Button
          type="button"
          size="sm"
          :variant="activeTab === 'yearly' ? 'default' : 'ghost'"
          class="h-8 px-3 text-xs"
          @click="activeTab = 'yearly'"
        >
          2027 Year-in-Review
        </Button>
      </div>
    </header>

    <MonthlyReviewPanel v-if="activeTab === 'monthly'" />
    <YearInReviewPanel v-else />
  </div>
</template>

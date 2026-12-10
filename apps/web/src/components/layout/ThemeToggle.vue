<script setup lang="ts">
import { Monitor, Moon, Sun } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/composables/useTheme';

const props = withDefaults(
  defineProps<{
    compact?: boolean;
  }>(),
  {
    compact: false,
  },
);

const { preference, isDark, toggleLightDark, cycleTheme } = useTheme();
</script>

<template>
  <Button
    v-if="props.compact"
    variant="ghost"
    size="icon-sm"
    type="button"
    :aria-label="isDark ? 'Switch to light theme' : 'Switch to dark theme'"
    :title="`Theme: ${preference} (click to toggle)`"
    @click="toggleLightDark"
  >
    <Sun v-if="isDark" class="size-4 text-warm" />
    <Moon v-else class="size-4 text-muted-foreground" />
  </Button>

  <Button
    v-else
    variant="outline"
    size="sm"
    type="button"
    class="gap-1.5 text-xs font-medium"
    :aria-label="`Theme preference: ${preference}. Click to cycle theme.`"
    @click="cycleTheme"
  >
    <Sun v-if="preference === 'light'" class="size-3.5 text-warm" />
    <Moon v-else-if="preference === 'dark'" class="size-3.5 text-primary" />
    <Monitor v-else class="size-3.5 text-muted-foreground" />
    <span class="capitalize">{{ preference }}</span>
  </Button>
</template>

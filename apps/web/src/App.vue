<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import AppShell from '@/components/layout/AppShell.vue';
import Toaster from '@/components/shared/Toaster.vue';
import { useTheme } from '@/composables/useTheme';

const route = useRoute();
const { initTheme } = useTheme();

const isPublicLayout = computed(() => Boolean(route.meta.public));

onMounted(() => {
  initTheme();
});
</script>

<template>
  <RouterView v-if="isPublicLayout" />
  <AppShell v-else>
    <RouterView />
  </AppShell>
  <Toaster />
</template>

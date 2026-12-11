<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import {
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Printer,
  X,
} from 'lucide-vue-next';
import { formatDisplayDate } from '@myplanner/shared';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/app.store';
import { useAuthStore } from '@/stores/auth.store';
import { useSettingsStore } from '@/stores/settings.store';
import { useToast } from '@/composables/useToast';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import ThemeToggle from './ThemeToggle.vue';
import { MOBILE_PRIMARY_IDS, NAV_ITEMS, type NavItem } from './navigation';

const route = useRoute();
const router = useRouter();
const appStore = useAppStore();
const authStore = useAuthStore();
const settingsStore = useSettingsStore();
const toast = useToast();

const primaryGroups: Array<{ key: NavItem['group']; label: string }> = [
  { key: 'daily', label: 'Daily Rhythm' },
  { key: 'growth', label: 'Growth & Clarity' },
  { key: 'stewardship', label: 'Stewardship' },
];

const settingsItem = computed(() => NAV_ITEMS.find((item) => item.id === 'settings')!);
const mobilePrimaryItems = computed(() =>
  MOBILE_PRIMARY_IDS.map((id) => NAV_ITEMS.find((item) => item.id === id)!),
);
const mobileDrawerItems = computed(() =>
  NAV_ITEMS.filter(
    (item) => !(MOBILE_PRIMARY_IDS as readonly string[]).includes(item.id),
  ),
);

const currentNavItem = computed(() => {
  const path = route.path;
  if (path.startsWith('/day/')) {
    return NAV_ITEMS.find((item) => item.id === 'today');
  }
  return NAV_ITEMS.find((item) => item.to === path) ?? NAV_ITEMS[0];
});

const formattedShortDate = computed(() =>
  formatDisplayDate(appStore.currentDateMYT, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }),
);

function isNavActive(item: NavItem): boolean {
  if (item.to === '/') return route.path === '/';
  if (item.id === 'today' && route.path.startsWith('/day/')) return true;
  return route.path === item.to || route.path.startsWith(`${item.to}/`);
}

function handlePrint() {
  window.print();
}

async function handleSignOut() {
  await authStore.logout();
  settingsStore.clear();
  appStore.setMobileDrawerOpen(false);
  toast.push('Signed out');
  await router.replace({ name: 'login' });
}

onMounted(() => {
  if (appStore.apiStatus === 'idle') {
    void appStore.checkApiHealth();
  }
});
</script>

<template>
  <div class="min-h-screen bg-background text-foreground flex flex-col lg:flex-row">
    <!-- Desktop Collapsible Sidebar -->
    <aside
      :class="
        cn(
          'no-print hidden lg:flex lg:flex-col lg:shrink-0 border-r border-sidebar-border bg-sidebar/95 transition-[width] duration-200 ease-out sticky top-0 h-screen',
          appStore.sidebarCollapsed ? 'w-[74px]' : 'w-[252px]',
        )
      "
    >
      <!-- Brand Header -->
      <div
        :class="
          cn(
            'flex items-center h-16 px-4 border-b border-sidebar-border/80',
            appStore.sidebarCollapsed ? 'justify-center' : 'justify-between',
          )
        "
      >
        <RouterLink
          to="/"
          class="flex items-center gap-2.5 min-w-0 group focus-visible:outline-none"
        >
          <span
            class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground text-xs font-semibold tracking-tight tabular-nums shadow-xs"
          >
            27
          </span>
          <div v-if="!appStore.sidebarCollapsed" class="min-w-0 leading-tight">
            <p class="font-editorial text-lg font-medium tracking-tight text-foreground truncate">
              Life Planner
            </p>
            <p class="text-[11px] text-muted-foreground tracking-wide tabular-nums">
              MYT · 2027
            </p>
          </div>
        </RouterLink>

        <Button
          v-if="!appStore.sidebarCollapsed"
          variant="ghost"
          size="icon-sm"
          type="button"
          aria-label="Collapse sidebar"
          class="text-muted-foreground hover:text-foreground"
          @click="appStore.toggleSidebar"
        >
          <PanelLeftClose class="size-4" />
        </Button>
      </div>

      <!-- Navigation Links -->
      <nav aria-label="Primary navigation" class="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        <div v-for="group in primaryGroups" :key="group.key" class="space-y-1">
          <p
            v-if="!appStore.sidebarCollapsed"
            class="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/80"
          >
            {{ group.label }}
          </p>
          <RouterLink
            v-for="item in NAV_ITEMS.filter((n) => n.group === group.key)"
            :key="item.id"
            :to="item.to"
            :title="appStore.sidebarCollapsed ? item.label : undefined"
            :class="
              cn(
                'flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors duration-150',
                appStore.sidebarCollapsed && 'justify-center px-0',
                isNavActive(item)
                  ? 'bg-card text-foreground shadow-[0_1px_2px_rgba(28,27,25,0.05)] border border-border/80'
                  : 'text-sidebar-foreground/80 hover:bg-accent/70 hover:text-foreground border border-transparent',
              )
            "
          >
            <component
              :is="item.icon"
              :class="
                cn(
                  'size-[18px] shrink-0 transition-colors',
                  isNavActive(item) ? 'text-primary' : 'text-muted-foreground',
                )
              "
            />
            <span v-if="!appStore.sidebarCollapsed" class="truncate">{{ item.label }}</span>
          </RouterLink>
        </div>
      </nav>

      <!-- Sidebar Footer -->
      <div class="p-3 border-t border-sidebar-border/80 space-y-2">
        <RouterLink
          :to="settingsItem.to"
          :title="appStore.sidebarCollapsed ? settingsItem.label : undefined"
          :class="
            cn(
              'flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
              appStore.sidebarCollapsed && 'justify-center px-0',
              isNavActive(settingsItem)
                ? 'bg-card text-foreground border border-border/80'
                : 'text-sidebar-foreground/80 hover:bg-accent/70 hover:text-foreground border border-transparent',
            )
          "
        >
          <component
            :is="settingsItem.icon"
            :class="
              cn(
                'size-[18px] shrink-0',
                isNavActive(settingsItem) ? 'text-primary' : 'text-muted-foreground',
              )
            "
          />
          <span v-if="!appStore.sidebarCollapsed" class="truncate">{{ settingsItem.label }}</span>
        </RouterLink>

        <div
          v-if="appStore.sidebarCollapsed"
          class="flex flex-col items-center gap-1 pt-1"
        >
          <ThemeToggle compact />
          <Button
            v-if="authStore.authenticated"
            variant="ghost"
            size="icon-sm"
            type="button"
            aria-label="Sign out"
            title="Sign out"
            class="text-muted-foreground hover:text-destructive"
            @click="handleSignOut"
          >
            <LogOut class="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            type="button"
            aria-label="Expand sidebar"
            class="text-muted-foreground hover:text-foreground"
            @click="appStore.toggleSidebar"
          >
            <PanelLeftOpen class="size-4" />
          </Button>
        </div>

        <div
          v-else
          class="flex items-center justify-between px-2 pt-1 text-xs text-muted-foreground"
        >
          <span class="inline-flex items-center gap-1.5 min-w-0">
            <span
              :class="
                cn(
                  'size-2 rounded-full shrink-0',
                  appStore.apiStatus === 'online'
                    ? 'bg-primary'
                    : appStore.apiStatus === 'offline'
                      ? 'bg-destructive'
                      : 'bg-warm animate-pulse',
                )
              "
            />
            <span class="text-[11px] truncate">
              {{
                authStore.user?.displayName ||
                (appStore.apiStatus === 'online'
                  ? 'API Connected'
                  : appStore.apiStatus === 'offline'
                    ? 'API Offline'
                    : 'Connecting…')
              }}
            </span>
          </span>
          <div class="flex items-center gap-0.5 shrink-0">
            <ThemeToggle compact />
            <Button
              v-if="authStore.authenticated"
              variant="ghost"
              size="icon-sm"
              type="button"
              aria-label="Sign out"
              title="Sign out"
              class="text-muted-foreground hover:text-destructive"
              @click="handleSignOut"
            >
              <LogOut class="size-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </aside>

    <!-- Main Column -->
    <div class="flex-1 flex flex-col min-w-0">
      <!-- Sticky Top Bar -->
      <header
        class="no-print sticky top-0 z-30 h-14 lg:h-16 border-b border-border/75 bg-background/85 backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3"
      >
        <div class="flex items-center gap-3 min-w-0">
          <RouterLink
            to="/"
            class="lg:hidden flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground text-xs font-semibold tabular-nums"
            aria-label="2027 Personal Life Planner Home"
          >
            27
          </RouterLink>
          <div class="min-w-0">
            <h1 class="text-sm sm:text-base font-semibold tracking-tight truncate">
              {{ currentNavItem?.label ?? '2027 Planner' }}
            </h1>
            <p class="hidden sm:block text-xs text-muted-foreground tabular-nums">
              {{ formattedShortDate }} · Asia/Kuala_Lumpur
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            type="button"
            class="hidden sm:inline-flex text-muted-foreground hover:text-foreground"
            title="Print current planner view"
            @click="handlePrint"
          >
            <Printer class="size-4" />
            <span class="hidden md:inline">Print</span>
          </Button>
          <ThemeToggle class="hidden sm:inline-flex" />
          <ThemeToggle compact class="sm:hidden" />
        </div>
      </header>

      <!-- Page Content -->
      <main
        class="print-full-width flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8 pb-24 lg:pb-12"
      >
        <slot />
      </main>
    </div>

    <!-- Mobile Bottom Navigation Bar -->
    <nav
      aria-label="Mobile navigation"
      class="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-card/95 backdrop-blur-md px-2 py-1.5"
    >
      <div class="grid grid-cols-5 gap-1 max-w-lg mx-auto">
        <RouterLink
          v-for="item in mobilePrimaryItems"
          :key="item.id"
          :to="item.to"
          :class="
            cn(
              'flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[11px] font-medium transition-colors',
              isNavActive(item)
                ? 'text-primary bg-primary/8'
                : 'text-muted-foreground hover:text-foreground',
            )
          "
        >
          <component :is="item.icon" class="size-[18px]" />
          <span>{{ item.shortLabel }}</span>
        </RouterLink>

        <button
          type="button"
          :aria-expanded="appStore.mobileDrawerOpen"
          aria-label="Open more modules"
          :class="
            cn(
              'flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[11px] font-medium transition-colors cursor-pointer',
              appStore.mobileDrawerOpen
                ? 'text-primary bg-primary/8'
                : 'text-muted-foreground hover:text-foreground',
            )
          "
          @click="appStore.setMobileDrawerOpen(!appStore.mobileDrawerOpen)"
        >
          <Menu class="size-[18px]" />
          <span>More</span>
        </button>
      </div>
    </nav>

    <!-- Mobile "More" Slide-Up Sheet -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="appStore.mobileDrawerOpen"
        class="no-print lg:hidden fixed inset-0 z-50 bg-foreground/25 backdrop-blur-[2px] flex items-end"
        @click.self="appStore.setMobileDrawerOpen(false)"
      >
        <div
          class="w-full rounded-t-2xl border-t border-border bg-card p-5 pb-8 shadow-xl space-y-4"
        >
          <div class="flex items-center justify-between">
            <div>
              <p class="font-editorial text-lg font-medium">More Modules</p>
              <p class="text-xs text-muted-foreground tabular-nums">{{ formattedShortDate }}</p>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              type="button"
              aria-label="Close navigation menu"
              @click="appStore.setMobileDrawerOpen(false)"
            >
              <X class="size-4" />
            </Button>
          </div>

          <Separator />

          <div class="grid grid-cols-2 gap-2.5">
            <RouterLink
              v-for="item in mobileDrawerItems"
              :key="item.id"
              :to="item.to"
              :class="
                cn(
                  'flex items-center gap-3 rounded-xl border p-3 text-sm font-medium transition-colors',
                  isNavActive(item)
                    ? 'border-primary/40 bg-primary/8 text-foreground'
                    : 'border-border/80 bg-background/60 text-foreground/90 hover:bg-accent',
                )
              "
              @click="appStore.setMobileDrawerOpen(false)"
            >
              <component :is="item.icon" class="size-4 text-primary shrink-0" />
              <span class="truncate">{{ item.label }}</span>
            </RouterLink>
          </div>

          <div v-if="authStore.authenticated" class="pt-1">
            <Button
              variant="outline"
              size="sm"
              type="button"
              class="w-full text-muted-foreground hover:text-destructive"
              @click="handleSignOut"
            >
              <LogOut class="size-3.5" />
              <span>Sign Out</span>
            </Button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

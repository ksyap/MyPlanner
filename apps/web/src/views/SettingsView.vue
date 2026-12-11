<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import {
  ArrowDown,
  ArrowUp,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  LayoutGrid,
  RotateCcw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-vue-next';
import {
  DASHBOARD_WIDGET_LABELS,
  DEFAULT_DASHBOARD_LAYOUT,
  normalizeDashboardLayout,
  type DashboardWidgetConfig,
  type DashboardWidgetId,
  type HolidayRegionPref,
  type ThemePreference,
} from '@myplanner/shared';
import { useAuthStore } from '@/stores/auth.store';
import { useSettingsStore } from '@/stores/settings.store';
import { useToast } from '@/composables/useToast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import BackupRestoreCard from '@/components/settings/BackupRestoreCard.vue';

const authStore = useAuthStore();
const settingsStore = useSettingsStore();
const toast = useToast();

const profileForm = reactive({
  displayName: '',
  timezone: 'Asia/Kuala_Lumpur',
  theme: 'system' as ThemePreference,
  holidayRegion: 'all' as HolidayRegionPref,
  customAffirmation: '',
});

const passphraseForm = reactive({
  currentPassphrase: '',
  newPassphrase: '',
  confirmNewPassphrase: '',
});

const savingPassphrase = ref(false);
const savingLayout = ref(false);
const seeding = ref(false);

const orderedWidgets = computed<DashboardWidgetConfig[]>(() =>
  normalizeDashboardLayout(settingsStore.settings?.dashboardLayout),
);

async function persistWidgetLayout(next: DashboardWidgetConfig[]) {
  const normalized = next.map((item, idx) => ({ ...item, order: idx }));
  savingLayout.value = true;
  try {
    await settingsStore.updateSettings({ dashboardLayout: normalized });
  } catch (err) {
    toast.error('Could not save Today layout', err instanceof Error ? err.message : undefined);
  } finally {
    savingLayout.value = false;
  }
}

async function toggleWidget(id: DashboardWidgetId) {
  const next = orderedWidgets.value.map((w) =>
    w.id === id ? { ...w, visible: !w.visible } : { ...w },
  );
  await persistWidgetLayout(next);
}

async function moveWidget(index: number, delta: -1 | 1) {
  const target = index + delta;
  if (target < 0 || target >= orderedWidgets.value.length) return;
  const copy = orderedWidgets.value.map((w) => ({ ...w }));
  const [moved] = copy.splice(index, 1);
  if (!moved) return;
  copy.splice(target, 0, moved);
  await persistWidgetLayout(copy);
}

async function resetWidgetLayout() {
  await persistWidgetLayout(DEFAULT_DASHBOARD_LAYOUT.map((w) => ({ ...w })));
  toast.success('Today Command Center layout reset');
}

function hydrateForm() {
  const s = settingsStore.settings;
  if (!s) return;
  profileForm.displayName = s.displayName;
  profileForm.timezone = s.timezone;
  profileForm.theme = s.theme;
  profileForm.holidayRegion = s.holidayRegion;
  profileForm.customAffirmation = s.customAffirmation ?? '';
}

onMounted(async () => {
  try {
    if (!settingsStore.settings) {
      await settingsStore.fetchSettings();
    }
    hydrateForm();
  } catch (err) {
    toast.error('Could not load settings', err instanceof Error ? err.message : undefined);
  }
});

async function savePreferences() {
  if (!profileForm.displayName.trim()) {
    toast.error('Display name is required');
    return;
  }
  try {
    await settingsStore.updateSettings({
      displayName: profileForm.displayName.trim(),
      timezone: profileForm.timezone.trim() || 'Asia/Kuala_Lumpur',
      theme: profileForm.theme,
      holidayRegion: profileForm.holidayRegion,
      customAffirmation: profileForm.customAffirmation.trim() || null,
    });
    hydrateForm();
    toast.success('Preferences saved');
  } catch (err) {
    toast.error('Failed to save preferences', err instanceof Error ? err.message : undefined);
  }
}

async function handleChangePassphrase() {
  if (passphraseForm.newPassphrase.length < 8) {
    toast.error('New passphrase must be at least 8 characters');
    return;
  }
  if (passphraseForm.newPassphrase !== passphraseForm.confirmNewPassphrase) {
    toast.error('New passphrases do not match');
    return;
  }

  savingPassphrase.value = true;
  try {
    await authStore.changePassphrase({
      currentPassphrase: passphraseForm.currentPassphrase,
      newPassphrase: passphraseForm.newPassphrase,
    });
    passphraseForm.currentPassphrase = '';
    passphraseForm.newPassphrase = '';
    passphraseForm.confirmNewPassphrase = '';
    toast.success('Passphrase updated', 'Your session has been refreshed.');
  } catch (err) {
    toast.error('Passphrase update failed', err instanceof Error ? err.message : undefined);
  } finally {
    savingPassphrase.value = false;
  }
}

async function handleReseed() {
  seeding.value = true;
  try {
    const result = await settingsStore.seedDefaults();
    toast.success(
      'Reference data verified',
      `${result.seeded.holidaysCount} Malaysian 2027 holidays & ${result.seeded.categoriesCount} MYR categories ensured.`,
    );
  } catch (err) {
    toast.error('Seed failed', err instanceof Error ? err.message : undefined);
  } finally {
    seeding.value = false;
  }
}
</script>

<template>
  <div class="max-w-3xl space-y-6">
    <div class="space-y-1.5">
      <h2 class="font-editorial text-3xl font-medium tracking-tight">Settings &amp; Security</h2>
      <p class="text-sm text-muted-foreground">
        Configure your personal 2027 planner preferences, Malaysian holiday region, and security.
      </p>
    </div>

    <!-- Preferences Card -->
    <Card>
      <CardHeader>
        <CardTitle class="flex items-center gap-2 text-base">
          <SlidersHorizontal class="size-4 text-primary" />
          <span>General Preferences</span>
        </CardTitle>
        <CardDescription>
          Stored privately in Cloudflare D1 and applied across all planner modules.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div v-if="settingsStore.loading && !settingsStore.settings" class="space-y-4">
          <Skeleton class="h-9 w-full" />
          <Skeleton class="h-9 w-full" />
          <Skeleton class="h-9 w-2/3" />
        </div>

        <form v-else class="space-y-4" @submit.prevent="savePreferences">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-1.5">
              <Label for="settings-name">Display Name</Label>
              <Input id="settings-name" v-model="profileForm.displayName" type="text" required />
            </div>

            <div class="space-y-1.5">
              <Label for="settings-timezone">Timezone</Label>
              <Input
                id="settings-timezone"
                v-model="profileForm.timezone"
                type="text"
                placeholder="Asia/Kuala_Lumpur"
              />
            </div>

            <div class="space-y-1.5">
              <Label for="settings-region">Malaysian Holiday Region</Label>
              <select
                id="settings-region"
                v-model="profileForm.holidayRegion"
                class="flex h-9 w-full rounded-lg border border-input bg-background px-3 py-1 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <option value="all">National + Kuala Lumpur &amp; Selangor</option>
                <option value="kl">National + Kuala Lumpur</option>
                <option value="selangor">National + Selangor</option>
              </select>
            </div>

            <div class="space-y-1.5">
              <Label for="settings-theme">Theme Appearance</Label>
              <select
                id="settings-theme"
                v-model="profileForm.theme"
                class="flex h-9 w-full rounded-lg border border-input bg-background px-3 py-1 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <option value="system">System default</option>
                <option value="light">Light (Warm Paper)</option>
                <option value="dark">Dark (Charcoal)</option>
              </select>
            </div>
          </div>

          <div class="space-y-1.5">
            <Label for="settings-affirmation">Custom Daily Affirmation (optional)</Label>
            <Input
              id="settings-affirmation"
              v-model="profileForm.customAffirmation"
              type="text"
              placeholder="Leave blank to use rotating daily affirmations"
            />
          </div>

          <div class="flex items-center justify-between pt-2">
            <Badge variant="outline" class="text-[11px]">Currency: MYR (RM)</Badge>
            <Button type="submit" size="sm" :disabled="settingsStore.saving">
              <Save class="size-3.5" />
              <span>{{ settingsStore.saving ? 'Saving…' : 'Save Preferences' }}</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>

    <!-- Today Command Center Widget Layout -->
    <Card>
      <CardHeader class="flex-row items-start justify-between space-y-0">
        <div class="space-y-1">
          <CardTitle class="flex items-center gap-2 text-base">
            <LayoutGrid class="size-4 text-primary" />
            <span>Today Command Center Layout</span>
          </CardTitle>
          <CardDescription>
            Show, hide, or reorder the modules displayed on your primary Today (/) page.
          </CardDescription>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          class="h-8 text-xs text-muted-foreground"
          :disabled="savingLayout"
          @click="resetWidgetLayout"
        >
          <RotateCcw class="size-3.5" />
          <span>Reset</span>
        </Button>
      </CardHeader>
      <CardContent>
        <div class="space-y-2">
          <div
            v-for="(item, idx) in orderedWidgets"
            :key="item.id"
            class="flex items-center justify-between gap-2 rounded-lg border border-border bg-background/70 px-3 py-2 text-sm"
          >
            <button
              type="button"
              class="inline-flex items-center gap-2.5 font-medium text-left truncate cursor-pointer"
              :class="item.visible ? 'text-foreground' : 'text-muted-foreground line-through'"
              :disabled="savingLayout"
              @click="toggleWidget(item.id)"
            >
              <Eye v-if="item.visible" class="size-4 text-primary shrink-0" />
              <EyeOff v-else class="size-4 text-muted-foreground shrink-0" />
              <span class="truncate">{{ DASHBOARD_WIDGET_LABELS[item.id] }}</span>
            </button>

            <div class="flex items-center gap-1 shrink-0">
              <Button
                variant="ghost"
                size="icon-sm"
                type="button"
                aria-label="Move module up"
                :disabled="idx === 0 || savingLayout"
                @click="moveWidget(idx, -1)"
              >
                <ArrowUp class="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                type="button"
                aria-label="Move module down"
                :disabled="idx === orderedWidgets.length - 1 || savingLayout"
                @click="moveWidget(idx, 1)"
              >
                <ArrowDown class="size-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>

    <!-- Security Card -->
    <Card>
      <CardHeader>
        <CardTitle class="flex items-center gap-2 text-base">
          <KeyRound class="size-4 text-primary" />
          <span>Security &amp; Passphrase</span>
        </CardTitle>
        <CardDescription>
          Update your private passphrase. Sessions use HMAC-SHA256 signed HttpOnly cookies.
        </CardDescription>
      </CardHeader>
      <CardContent class="space-y-4">
        <div
          v-if="authStore.cfAccessMode"
          class="flex items-center gap-2 rounded-lg border border-primary/25 bg-primary/8 px-3 py-2 text-xs text-foreground"
        >
          <ShieldCheck class="size-4 text-primary shrink-0" />
          <span>Cloudflare Access email header authentication is enabled on this Worker.</span>
        </div>

        <form class="space-y-4" @submit.prevent="handleChangePassphrase">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="space-y-1.5">
              <Label for="current-pass">Current Passphrase</Label>
              <Input
                id="current-pass"
                v-model="passphraseForm.currentPassphrase"
                type="password"
                autocomplete="current-password"
                required
              />
            </div>
            <div class="space-y-1.5">
              <Label for="new-pass">New Passphrase</Label>
              <Input
                id="new-pass"
                v-model="passphraseForm.newPassphrase"
                type="password"
                autocomplete="new-password"
                placeholder="Min 8 characters"
                required
              />
            </div>
            <div class="space-y-1.5">
              <Label for="confirm-pass">Confirm New</Label>
              <Input
                id="confirm-pass"
                v-model="passphraseForm.confirmNewPassphrase"
                type="password"
                autocomplete="new-password"
                required
              />
            </div>
          </div>

          <div class="flex justify-end">
            <Button type="submit" variant="outline" size="sm" :disabled="savingPassphrase">
              <span>{{ savingPassphrase ? 'Updating…' : 'Update Passphrase' }}</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>

    <!-- Export, Backup & Restore -->
    <BackupRestoreCard />

    <!-- Reference Data Card -->
    <Card>
      <CardHeader>
        <CardTitle class="flex items-center gap-2 text-base">
          <Database class="size-4 text-primary" />
          <span>2027 Reference Data</span>
        </CardTitle>
        <CardDescription>
          Ensure 2027 Malaysian public holidays and default MYR expense categories are seeded.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="text-sm text-muted-foreground">
            Safely add any missing default 2027 holidays or MYR categories without overwriting
            existing records.
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            :disabled="seeding"
            class="shrink-0"
            @click="handleReseed"
          >
            <span>{{ seeding ? 'Seeding…' : 'Verify & Seed Defaults' }}</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  </div>
</template>

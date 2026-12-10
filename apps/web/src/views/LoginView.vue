<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Lock, ShieldCheck, Sparkles } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth.store';
import { useSettingsStore } from '@/stores/settings.store';
import { useToast } from '@/composables/useToast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import ThemeToggle from '@/components/layout/ThemeToggle.vue';

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const settingsStore = useSettingsStore();
const toast = useToast();

const displayName = ref('');
const passphrase = ref('');
const confirmPassphrase = ref('');
const submitting = ref(false);
const errorMessage = ref('');

const isSetupMode = computed(() => authStore.checked && !authStore.initialized);

onMounted(async () => {
  await authStore.fetchStatus(true);
  if (authStore.authenticated) {
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/';
    await router.replace(redirect);
  }
});

async function handleSubmit() {
  errorMessage.value = '';

  if (isSetupMode.value) {
    if (!displayName.value.trim()) {
      errorMessage.value = 'Please enter your name.';
      return;
    }
    if (passphrase.value.length < 8) {
      errorMessage.value = 'Passphrase must be at least 8 characters.';
      return;
    }
    if (passphrase.value !== confirmPassphrase.value) {
      errorMessage.value = 'Passphrases do not match.';
      return;
    }
  } else if (!passphrase.value) {
    errorMessage.value = 'Please enter your passphrase.';
    return;
  }

  submitting.value = true;
  try {
    if (isSetupMode.value) {
      await authStore.setup({
        displayName: displayName.value.trim(),
        passphrase: passphrase.value,
      });
      toast.success('2027 Planner initialized', 'Malaysian 2027 holidays and default categories seeded.');
    } else {
      await authStore.login(passphrase.value);
      toast.success('Welcome back');
    }

    await settingsStore.fetchSettings().catch(() => {});
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/';
    await router.replace(redirect);
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : 'Authentication failed';
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="min-h-screen bg-background bg-journal-dots flex flex-col justify-between p-4 sm:p-6">
    <div class="flex items-center justify-between max-w-5xl w-full mx-auto">
      <div class="flex items-center gap-2.5">
        <span
          class="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-mono text-xs font-semibold shadow-xs"
        >
          27
        </span>
        <span class="font-editorial text-lg font-medium tracking-tight">Life Planner</span>
      </div>
      <ThemeToggle />
    </div>

    <main class="w-full max-w-md mx-auto my-10">
      <Card class="shadow-md border-border/90">
        <CardHeader class="space-y-2 pb-4">
          <div class="flex items-center gap-2">
            <Badge variant="default" class="font-mono text-[11px]">
              {{ isSetupMode ? 'First-Time Setup' : 'Private Access' }}
            </Badge>
            <Badge variant="outline" class="font-mono text-[11px]">MYT · 2027</Badge>
          </div>
          <CardTitle class="font-editorial text-2xl sm:text-3xl font-medium">
            {{ isSetupMode ? 'Prepare your 2027 workspace' : 'Unlock your 2027 planner' }}
          </CardTitle>
          <CardDescription>
            {{
              isSetupMode
                ? 'Create a private passphrase to secure your planner. 2027 Malaysian holidays and MYR categories will be seeded automatically.'
                : 'Enter your personal passphrase to access your tasks, calendar, journal, and MYR finances.'
            }}
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form class="space-y-4" @submit.prevent="handleSubmit">
            <div v-if="isSetupMode" class="space-y-1.5">
              <Label for="display-name">Your Name</Label>
              <Input
                id="display-name"
                v-model="displayName"
                type="text"
                autocomplete="name"
                placeholder="e.g. Alex"
                required
              />
            </div>

            <div class="space-y-1.5">
              <Label for="passphrase">Passphrase</Label>
              <Input
                id="passphrase"
                v-model="passphrase"
                type="password"
                :autocomplete="isSetupMode ? 'new-password' : 'current-password'"
                :placeholder="isSetupMode ? 'Minimum 8 characters' : 'Enter your passphrase'"
                required
              />
            </div>

            <div v-if="isSetupMode" class="space-y-1.5">
              <Label for="confirm-passphrase">Confirm Passphrase</Label>
              <Input
                id="confirm-passphrase"
                v-model="confirmPassphrase"
                type="password"
                autocomplete="new-password"
                placeholder="Re-enter your passphrase"
                required
              />
            </div>

            <p
              v-if="errorMessage"
              role="alert"
              class="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {{ errorMessage }}
            </p>

            <Button type="submit" class="w-full" :disabled="submitting || !authStore.checked">
              <Sparkles v-if="isSetupMode" class="size-4" />
              <Lock v-else class="size-4" />
              <span>
                {{
                  submitting
                    ? 'Verifying…'
                    : isSetupMode
                      ? 'Initialize 2027 Planner'
                      : 'Unlock Planner'
                }}
              </span>
            </Button>

            <div class="flex items-center gap-2 pt-2 text-xs text-muted-foreground">
              <ShieldCheck class="size-4 text-primary shrink-0" />
              <span>
                Protected with PBKDF2-SHA256 &amp; HttpOnly signed cookies on Cloudflare D1.
              </span>
            </div>
          </form>
        </CardContent>
      </Card>
    </main>

    <footer class="text-center text-xs text-muted-foreground font-mono">
      Private Single-User Edition · Asia/Kuala_Lumpur · MYR
    </footer>
  </div>
</template>

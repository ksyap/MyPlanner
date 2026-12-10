<script setup lang="ts">
import { ref } from 'vue';
import {
  AlertTriangle,
  Download,
  FileJson,
  FileSpreadsheet,
  Upload,
} from 'lucide-vue-next';
import {
  backupPayloadSchema,
  formatMYTDateTime,
  type BackupPayload,
  type BackupPreview,
} from '@myplanner/shared';
import { apiClient, extractApiError } from '@/lib/api';
import { useSettingsStore } from '@/stores/settings.store';
import { useToast } from '@/composables/useToast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

const settingsStore = useSettingsStore();
const toast = useToast();

const exporting = ref<null | 'json' | 'expenses' | 'tasks'>(null);
const previewing = ref(false);
const restoring = ref(false);
const pendingPayload = ref<BackupPayload | null>(null);
const pendingPreview = ref<BackupPreview | null>(null);
const restoreError = ref('');
const fileInputRef = ref<HTMLInputElement | null>(null);

async function triggerDownload(url: string, fallbackFilename: string, kind: 'json' | 'expenses' | 'tasks') {
  exporting.value = kind;
  try {
    const res = await fetch(url, { credentials: 'same-origin' });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Export failed'));
    }
    const disposition = res.headers.get('Content-Disposition') ?? '';
    const match = /filename="([^"]+)"/.exec(disposition);
    const filename = match?.[1] ?? fallbackFilename;
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(blobUrl);
    toast.success('Export downloaded', filename);
  } catch (err) {
    toast.error('Export failed', err instanceof Error ? err.message : undefined);
  } finally {
    exporting.value = null;
  }
}

async function handleFileSelected(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  restoreError.value = '';
  pendingPayload.value = null;
  pendingPreview.value = null;

  if (!file) return;

  previewing.value = true;
  try {
    const text = await file.text();
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(text);
    } catch {
      throw new Error('Selected file is not valid JSON.');
    }

    const clientCheck = backupPayloadSchema.safeParse(parsedJson);
    if (!clientCheck.success) {
      const firstIssue = clientCheck.error.issues[0];
      throw new Error(
        `Invalid backup format${firstIssue ? `: ${firstIssue.path.join('.')} — ${firstIssue.message}` : ''}`,
      );
    }

    const res = await apiClient.api.backup.preview.$post({
      json: clientCheck.data,
    });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Backup validation failed'));
    }
    const data = await res.json();
    pendingPayload.value = clientCheck.data;
    pendingPreview.value = data.preview;
  } catch (err) {
    restoreError.value = err instanceof Error ? err.message : 'Could not parse backup file.';
  } finally {
    previewing.value = false;
    input.value = '';
  }
}

function cancelRestore() {
  pendingPayload.value = null;
  pendingPreview.value = null;
  restoreError.value = '';
}

async function confirmRestore() {
  if (!pendingPayload.value) return;
  restoring.value = true;
  try {
    const res = await apiClient.api.backup.restore.$post({
      json: pendingPayload.value,
    });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Restore failed'));
    }
    const data = await res.json();
    await settingsStore.fetchSettings().catch(() => {});
    cancelRestore();
    toast.success(
      'Backup restored successfully',
      `${data.restored.totalRecords} total records imported.`,
    );
  } catch (err) {
    toast.error('Restore failed', err instanceof Error ? err.message : undefined);
  } finally {
    restoring.value = false;
  }
}
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle class="flex items-center gap-2 text-base">
        <Download class="size-4 text-primary" />
        <span>Export &amp; Backup</span>
      </CardTitle>
      <CardDescription>
        Download your entire 2027 planner as structured JSON, export spreadsheets to CSV, or restore
        from a previous backup.
      </CardDescription>
    </CardHeader>

    <CardContent class="space-y-5">
      <!-- Export Buttons -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <Button
          type="button"
          variant="default"
          size="sm"
          class="justify-start"
          :disabled="exporting !== null"
          @click="triggerDownload('/api/backup/export.json', 'myplanner-2027-backup.json', 'json')"
        >
          <FileJson class="size-4" />
          <span>{{ exporting === 'json' ? 'Exporting…' : 'Full Backup (.json)' }}</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          class="justify-start"
          :disabled="exporting !== null"
          @click="triggerDownload('/api/backup/expenses.csv', 'myplanner-2027-expenses.csv', 'expenses')"
        >
          <FileSpreadsheet class="size-4 text-primary" />
          <span>{{ exporting === 'expenses' ? 'Exporting…' : 'Expenses (.csv)' }}</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          class="justify-start"
          :disabled="exporting !== null"
          @click="triggerDownload('/api/backup/tasks.csv', 'myplanner-2027-tasks.csv', 'tasks')"
        >
          <FileSpreadsheet class="size-4 text-primary" />
          <span>{{ exporting === 'tasks' ? 'Exporting…' : 'Tasks (.csv)' }}</span>
        </Button>
      </div>

      <Separator />

      <!-- JSON Restore Section -->
      <div class="space-y-3">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p class="text-sm font-medium">Restore from JSON Backup</p>
            <p class="text-xs text-muted-foreground">
              Validates schema and previews record counts before replacing current planner data.
              Your login passphrase is never overwritten.
            </p>
          </div>
          <input
            ref="fileInputRef"
            type="file"
            accept=".json,application/json"
            class="hidden"
            @change="handleFileSelected"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            class="shrink-0"
            :disabled="previewing || restoring"
            @click="fileInputRef?.click()"
          >
            <Upload class="size-3.5" />
            <span>{{ previewing ? 'Validating…' : 'Choose .json File' }}</span>
          </Button>
        </div>

        <p
          v-if="restoreError"
          role="alert"
          class="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          {{ restoreError }}
        </p>

        <!-- Confirmation Preview Box -->
        <div
          v-if="pendingPreview"
          class="rounded-xl border border-warm/45 bg-warm/8 p-4 space-y-3"
        >
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-start gap-2.5">
              <AlertTriangle class="size-4 text-warm shrink-0 mt-0.5" />
              <div class="space-y-0.5">
                <p class="text-sm font-semibold text-foreground">
                  Confirm Backup Restore ({{ pendingPreview.totalRecords }} records)
                </p>
                <p class="text-xs text-muted-foreground">
                  Exported: {{ formatMYTDateTime(pendingPreview.exportedAt) }} · Schema v{{
                    pendingPreview.version
                  }}
                </p>
              </div>
            </div>
            <Badge variant="warm" class="font-mono text-[10px]">Replaces Existing Data</Badge>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
            <div class="rounded-lg bg-card/90 border border-border/70 px-2.5 py-1.5">
              Tasks: <strong>{{ pendingPreview.counts.tasks }}</strong>
            </div>
            <div class="rounded-lg bg-card/90 border border-border/70 px-2.5 py-1.5">
              Events: <strong>{{ pendingPreview.counts.events }}</strong>
            </div>
            <div class="rounded-lg bg-card/90 border border-border/70 px-2.5 py-1.5">
              Holidays: <strong>{{ pendingPreview.counts.holidays }}</strong>
            </div>
            <div class="rounded-lg bg-card/90 border border-border/70 px-2.5 py-1.5">
              Goals: <strong>{{ pendingPreview.counts.goals }}</strong>
            </div>
            <div class="rounded-lg bg-card/90 border border-border/70 px-2.5 py-1.5">
              Habits: <strong>{{ pendingPreview.counts.habits }}</strong>
            </div>
            <div class="rounded-lg bg-card/90 border border-border/70 px-2.5 py-1.5">
              Journal: <strong>{{ pendingPreview.counts.journalEntries }}</strong>
            </div>
            <div class="rounded-lg bg-card/90 border border-border/70 px-2.5 py-1.5">
              Expenses: <strong>{{ pendingPreview.counts.expenses }}</strong>
            </div>
            <div class="rounded-lg bg-card/90 border border-border/70 px-2.5 py-1.5">
              Reviews: <strong>{{ pendingPreview.counts.monthlyReviews }}</strong>
            </div>
          </div>

          <div class="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              :disabled="restoring"
              @click="cancelRestore"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              :disabled="restoring"
              @click="confirmRestore"
            >
              {{ restoring ? 'Restoring…' : 'Confirm & Restore Data' }}
            </Button>
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
</template>

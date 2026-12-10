<script setup lang="ts">
import { computed, ref } from 'vue';
import { Columns2, Eye, PencilLine } from 'lucide-vue-next';
import { renderMarkdownSafe } from '@/lib/markdown';
import { Button } from '@/components/ui/button';

const props = withDefaults(
  defineProps<{
    modelValue: string;
    placeholder?: string;
    minHeightClass?: string;
  }>(),
  {
    placeholder: 'Write freely in Markdown (# Heading, **bold**, - list, > quote)…',
    minHeightClass: 'min-h-[220px]',
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const mode = ref<'write' | 'split' | 'preview'>('write');

const renderedHtml = computed(() => renderMarkdownSafe(props.modelValue));

function onInput(event: Event) {
  emit('update:modelValue', (event.target as HTMLTextAreaElement).value);
}

function insertSnippet(snippet: string) {
  const next = props.modelValue
    ? `${props.modelValue}${props.modelValue.endsWith('\n') ? '' : '\n'}${snippet}`
    : snippet;
  emit('update:modelValue', next);
}
</script>

<template>
  <div class="rounded-xl border border-input bg-background overflow-hidden">
    <!-- Toolbar -->
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-muted/35 px-3 py-1.5">
      <div class="flex items-center gap-1 text-xs">
        <button
          type="button"
          class="rounded px-2 py-0.5 text-muted-foreground hover:bg-accent hover:text-foreground font-mono cursor-pointer"
          title="Insert heading"
          @click="insertSnippet('## ')"
        >
          H2
        </button>
        <button
          type="button"
          class="rounded px-2 py-0.5 text-muted-foreground hover:bg-accent hover:text-foreground font-semibold cursor-pointer"
          title="Insert bold text"
          @click="insertSnippet('**bold**')"
        >
          B
        </button>
        <button
          type="button"
          class="rounded px-2 py-0.5 text-muted-foreground hover:bg-accent hover:text-foreground italic cursor-pointer"
          title="Insert italic text"
          @click="insertSnippet('*italic*')"
        >
          I
        </button>
        <button
          type="button"
          class="rounded px-2 py-0.5 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
          title="Insert bullet list"
          @click="insertSnippet('- ')"
        >
          List
        </button>
        <button
          type="button"
          class="rounded px-2 py-0.5 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
          title="Insert quote"
          @click="insertSnippet('> ')"
        >
          Quote
        </button>
      </div>

      <div class="inline-flex items-center rounded-md border border-border bg-card p-0.5">
        <Button
          type="button"
          size="sm"
          :variant="mode === 'write' ? 'secondary' : 'ghost'"
          class="h-6 px-2 text-[11px] gap-1"
          @click="mode = 'write'"
        >
          <PencilLine class="size-3" />
          <span>Write</span>
        </Button>
        <Button
          type="button"
          size="sm"
          :variant="mode === 'split' ? 'secondary' : 'ghost'"
          class="hidden sm:inline-flex h-6 px-2 text-[11px] gap-1"
          @click="mode = 'split'"
        >
          <Columns2 class="size-3" />
          <span>Split</span>
        </Button>
        <Button
          type="button"
          size="sm"
          :variant="mode === 'preview' ? 'secondary' : 'ghost'"
          class="h-6 px-2 text-[11px] gap-1"
          @click="mode = 'preview'"
        >
          <Eye class="size-3" />
          <span>Preview</span>
        </Button>
      </div>
    </div>

    <!-- Editor / Preview Pane -->
    <div :class="mode === 'split' ? 'grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-border/80' : ''">
      <textarea
        v-if="mode === 'write' || mode === 'split'"
        :value="props.modelValue"
        :placeholder="props.placeholder"
        :class="[
          'w-full resize-y bg-transparent p-3.5 text-sm text-foreground font-mono leading-relaxed focus:outline-none',
          props.minHeightClass,
        ]"
        @input="onInput"
      />

      <div
        v-if="mode === 'preview' || mode === 'split'"
        :class="['p-4 overflow-y-auto', props.minHeightClass]"
      >
        <div
          v-if="renderedHtml"
          class="markdown-prose"
          v-html="renderedHtml"
        />
        <p v-else class="text-xs text-muted-foreground italic">
          Nothing to preview yet. Start writing in Markdown.
        </p>
      </div>
    </div>
  </div>
</template>

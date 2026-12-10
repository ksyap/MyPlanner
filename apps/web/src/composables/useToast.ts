import { ref } from 'vue';

export type ToastVariant = 'default' | 'success' | 'error';

export interface ToastItem {
  id: number;
  title: string;
  description?: string;
  variant: ToastVariant;
}

const toasts = ref<ToastItem[]>([]);
let nextToastId = 1;

export function useToast() {
  function dismiss(id: number) {
    toasts.value = toasts.value.filter((item) => item.id !== id);
  }

  function push(title: string, options?: { description?: string; variant?: ToastVariant; durationMs?: number }) {
    const id = nextToastId++;
    toasts.value.push({
      id,
      title,
      description: options?.description,
      variant: options?.variant ?? 'default',
    });

    const duration = options?.durationMs ?? 3800;
    if (duration > 0) {
      setTimeout(() => dismiss(id), duration);
    }
    return id;
  }

  return {
    toasts,
    push,
    dismiss,
    success: (title: string, description?: string) => push(title, { description, variant: 'success' }),
    error: (title: string, description?: string) => push(title, { description, variant: 'error', durationMs: 5000 }),
  };
}

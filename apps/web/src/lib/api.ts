import { hc } from 'hono/client';
import type { AppType } from '@myplanner/api/rpc';
import type { HealthResponse } from '@myplanner/shared';

export const apiClient = hc<AppType>('/', {
  init: {
    credentials: 'same-origin',
  },
});

export async function extractApiError(response: Response, fallback: string): Promise<string> {
  try {
    const data = (await response.json()) as {
      error?: string | { issues?: Array<{ message?: string }> };
      message?: string;
    };
    if (typeof data.error === 'string' && data.error.trim()) {
      return data.error;
    }
    if (typeof data.error === 'object' && Array.isArray(data.error?.issues)) {
      const first = data.error.issues[0]?.message;
      if (first) return first;
    }
    if (typeof data.message === 'string' && data.message.trim()) {
      return data.message;
    }
  } catch {
    // Ignore JSON parse errors
  }
  return `${fallback} (${response.status})`;
}

export async function fetchApiHealth(): Promise<HealthResponse> {
  const response = await apiClient.api.health.$get();
  if (!response.ok) {
    throw new Error(await extractApiError(response, 'Health check failed'));
  }
  return response.json();
}

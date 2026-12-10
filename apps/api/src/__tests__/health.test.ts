import { describe, expect, it } from 'vitest';
import { healthResponseSchema } from '@myplanner/shared';
import { createApp } from '../app';

describe('API foundation routes', () => {
  it('GET /api/health returns valid MYT health payload and security headers', async () => {
    const { app } = createApp();
    const res = await app.request('/api/health');

    expect(res.status).toBe(200);
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('x-frame-options')).toBe('DENY');

    const json = await res.json();
    const parsed = healthResponseSchema.parse(json);
    expect(parsed.status).toBe('ok');
    expect(parsed.timezone).toBe('Asia/Kuala_Lumpur');
  });

  it('returns structured 404 JSON for unknown /api routes', async () => {
    const { app } = createApp();
    const res = await app.request('/api/does-not-exist');

    expect(res.status).toBe(404);
    const json = (await res.json()) as { error: string; path: string };
    expect(json.error).toBe('Not found');
    expect(json.path).toBe('/api/does-not-exist');
  });
});

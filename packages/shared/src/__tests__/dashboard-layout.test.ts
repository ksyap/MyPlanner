import { describe, expect, it } from 'vitest';
import {
  DASHBOARD_WIDGET_IDS,
  DEFAULT_DASHBOARD_LAYOUT,
  normalizeDashboardLayout,
} from '../constants/defaults';

describe('Today Command Center widget layout normalization', () => {
  it('returns all 7 default widgets when no saved layout exists', () => {
    const layout = normalizeDashboardLayout(null);
    expect(layout.map((w) => w.id)).toEqual([...DASHBOARD_WIDGET_IDS]);
    expect(layout).toHaveLength(DEFAULT_DASHBOARD_LAYOUT.length);
  });

  it('preserves saved order/visibility and appends newly added focus & reflection widgets', () => {
    const legacy = [
      { id: 'finance' as const, visible: true, order: 0 },
      { id: 'priorities' as const, visible: true, order: 1 },
      { id: 'events' as const, visible: false, order: 2 },
      { id: 'habits' as const, visible: true, order: 3 },
      { id: 'goals' as const, visible: true, order: 4 },
    ];

    const normalized = normalizeDashboardLayout(legacy);
    expect(normalized.map((w) => w.id)).toEqual([
      'finance',
      'priorities',
      'events',
      'habits',
      'goals',
      'focus',
      'reflection',
    ]);
    expect(normalized.find((w) => w.id === 'events')?.visible).toBe(false);
    expect(normalized.find((w) => w.id === 'focus')?.visible).toBe(true);
    expect(normalized.find((w) => w.id === 'reflection')?.visible).toBe(true);
    expect(normalized.map((w) => w.order)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });
});

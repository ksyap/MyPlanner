export const DEFAULT_TIMEZONE = 'Asia/Kuala_Lumpur' as const;
export const DEFAULT_CURRENCY = 'MYR' as const;
export const CURRENCY_SYMBOL = 'RM' as const;
export const PLANNER_YEAR = 2027 as const;

export const DASHBOARD_WIDGET_IDS = [
  'priorities',
  'events',
  'habits',
  'goals',
  'finance',
] as const;

export type DashboardWidgetId = (typeof DASHBOARD_WIDGET_IDS)[number];

export interface DashboardWidgetConfig {
  id: DashboardWidgetId;
  visible: boolean;
  order: number;
}

export const DEFAULT_DASHBOARD_LAYOUT: DashboardWidgetConfig[] = [
  { id: 'priorities', visible: true, order: 0 },
  { id: 'events', visible: true, order: 1 },
  { id: 'habits', visible: true, order: 2 },
  { id: 'goals', visible: true, order: 3 },
  { id: 'finance', visible: true, order: 4 },
];

export const DAILY_AFFIRMATIONS: readonly string[] = [
  'Small, deliberate steps today shape the entire year.',
  'Clarity comes from choosing what truly matters—and letting the rest wait.',
  'Consistency outperforms intensity when building a calm, resilient life.',
  'Protect your attention; it is your most valuable currency.',
  'Progress is quiet: honour the work you complete today.',
  'Move at a steady pace—2027 is a marathon, not a sprint.',
  'Done with care is better than endlessly planned.',
  'Rest is part of the rhythm, not a detour from it.',
  'Focus on the next right action, one block at a time.',
  'Gratitude anchors the mind before ambition sets the course.',
  'Your habits are daily votes for the person you are becoming.',
  'Keep the main thing the main thing.',
];

export function getDailyAffirmation(isoDate: string): string {
  let hash = 0;
  for (let i = 0; i < isoDate.length; i++) {
    hash = (hash * 31 + isoDate.charCodeAt(i)) >>> 0;
  }
  return DAILY_AFFIRMATIONS[hash % DAILY_AFFIRMATIONS.length] ?? DAILY_AFFIRMATIONS[0]!;
}

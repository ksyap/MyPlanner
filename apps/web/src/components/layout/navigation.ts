import type { Component } from 'vue';
import {
  BookOpen,
  CalendarDays,
  CheckSquare,
  Compass,
  Flame,
  Settings,
  Sparkles,
  Sun,
  Wallet,
} from 'lucide-vue-next';

export interface NavItem {
  id: string;
  label: string;
  shortLabel: string;
  to: string;
  icon: Component;
  group: 'daily' | 'growth' | 'stewardship' | 'system';
  description: string;
  phase: string;
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Today',
    shortLabel: 'Today',
    to: '/',
    icon: Sun,
    group: 'daily',
    description:
      'Actionable Today Command Center with weekly strip, priorities, time blocks, habit grid, Pomodoro, and reflection.',
    phase: 'Phase 3B',
  },
  {
    id: 'today',
    label: 'Daily Planner',
    shortLabel: 'Planner',
    to: '/today',
    icon: CheckSquare,
    group: 'daily',
    description: 'Dedicated printable day sheet with time blocks, priorities, highlights, and carryover.',
    phase: 'Phase 3A',
  },
  {
    id: 'calendar',
    label: 'Calendar',
    shortLabel: 'Calendar',
    to: '/calendar',
    icon: CalendarDays,
    group: 'daily',
    description: '2027 Yearly, Monthly, Weekly, and Daily views with Malaysian public holidays.',
    phase: 'Phase 3B',
  },
  {
    id: 'goals',
    label: 'Goals',
    shortLabel: 'Goals',
    to: '/goals',
    icon: Compass,
    group: 'growth',
    description: 'Annual (2027), Quarterly (Q1–Q4), and Monthly goals with milestone checklists.',
    phase: 'Phase 4A',
  },
  {
    id: 'habits',
    label: 'Habits',
    shortLabel: 'Habits',
    to: '/habits',
    icon: Flame,
    group: 'growth',
    description: 'Daily/weekly routines, streaks, heatmaps, and consistency charts.',
    phase: 'Phase 4A',
  },
  {
    id: 'journal',
    label: 'Journal',
    shortLabel: 'Journal',
    to: '/journal',
    icon: BookOpen,
    group: 'growth',
    description: 'Private daily Markdown entries, mood tracking, gratitude, and reflections.',
    phase: 'Phase 4B',
  },
  {
    id: 'finance',
    label: 'Finance (MYR)',
    shortLabel: 'Finance',
    to: '/finance',
    icon: Wallet,
    group: 'stewardship',
    description: 'Income, expenses, custom categories, monthly budgets, and net savings in RM.',
    phase: 'Phase 5',
  },
  {
    id: 'reviews',
    label: 'Reviews',
    shortLabel: 'Reviews',
    to: '/reviews',
    icon: Sparkles,
    group: 'stewardship',
    description: 'Jan–Dec 2027 monthly reflections and consolidated 2027 Year-in-Review.',
    phase: 'Phase 4B',
  },
  {
    id: 'settings',
    label: 'Settings & Backup',
    shortLabel: 'Settings',
    to: '/settings',
    icon: Settings,
    group: 'system',
    description: 'Preferences, dashboard widgets, security, and JSON/CSV export & restore.',
    phase: 'Phase 2 & 6',
  },
];

export const MOBILE_PRIMARY_IDS = ['dashboard', 'calendar', 'habits', 'journal'] as const;

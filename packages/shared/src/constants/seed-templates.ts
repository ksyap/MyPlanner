export interface DefaultExpenseCategory {
  name: string;
  color: string;
  icon: string;
  sortOrder: number;
}

export const DEFAULT_EXPENSE_CATEGORIES: readonly DefaultExpenseCategory[] = [
  { name: 'Food & Dining', color: '#C27D38', icon: 'utensils', sortOrder: 0 },
  { name: 'Groceries', color: '#2E5E4E', icon: 'shopping-basket', sortOrder: 1 },
  { name: 'Transport & Petrol', color: '#3E6B89', icon: 'car', sortOrder: 2 },
  { name: 'Housing & Utilities', color: '#6E5A7E', icon: 'home', sortOrder: 3 },
  { name: 'Health & Wellness', color: '#4B866B', icon: 'heart-pulse', sortOrder: 4 },
  { name: 'Family & Gifts', color: '#B85D5B', icon: 'gift', sortOrder: 5 },
  { name: 'Learning & Books', color: '#4E658C', icon: 'book-open', sortOrder: 6 },
  { name: 'Subscriptions & Tech', color: '#5E6873', icon: 'laptop', sortOrder: 7 },
  { name: 'Lifestyle & Leisure', color: '#9B7646', icon: 'sparkles', sortOrder: 8 },
  { name: 'Savings & Investments', color: '#2B6E5C', icon: 'piggy-bank', sortOrder: 9 },
];

export interface StarterHabitTemplate {
  name: string;
  description: string;
  category: string;
  color: string;
  frequencyType: 'daily' | 'weekly';
  targetPerWeek: number;
}

export const STARTER_HABITS: readonly StarterHabitTemplate[] = [
  {
    name: 'Morning walk',
    description: '20–30 minutes outdoor sunlight walk to start the day.',
    category: 'Health',
    color: '#2E5E4E',
    frequencyType: 'daily',
    targetPerWeek: 7,
  },
  {
    name: 'Exercise',
    description: 'Strength, cardio, or mobility workout session.',
    category: 'Health',
    color: '#3E6B89',
    frequencyType: 'weekly',
    targetPerWeek: 4,
  },
  {
    name: 'Reading',
    description: 'Read at least 20 minutes of non-fiction or literature.',
    category: 'Learning',
    color: '#C27D38',
    frequencyType: 'daily',
    targetPerWeek: 7,
  },
  {
    name: 'Meditation',
    description: '10 minutes of calm breathing or mindfulness.',
    category: 'Mindfulness',
    color: '#6E5A7E',
    frequencyType: 'daily',
    targetPerWeek: 7,
  },
  {
    name: 'Posture exercises',
    description: 'Desk stretches, chin tucks, and thoracic mobility.',
    category: 'Health',
    color: '#4B866B',
    frequencyType: 'daily',
    targetPerWeek: 7,
  },
  {
    name: 'Water intake',
    description: 'Drink at least 2.5L of water throughout the day.',
    category: 'Health',
    color: '#3B7EA1',
    frequencyType: 'daily',
    targetPerWeek: 7,
  },
  {
    name: 'English practice',
    description: 'Active writing, speaking, or vocabulary practice.',
    category: 'Learning',
    color: '#9B7646',
    frequencyType: 'weekly',
    targetPerWeek: 5,
  },
];

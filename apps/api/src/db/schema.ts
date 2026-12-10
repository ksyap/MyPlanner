import {
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  displayName: text('display_name').notNull(),
  passphraseHash: text('passphrase_hash').notNull(),
  passphraseSalt: text('passphrase_salt').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const settings = sqliteTable(
  'settings',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    timezone: text('timezone').notNull().default('Asia/Kuala_Lumpur'),
    currency: text('currency').notNull().default('MYR'),
    theme: text('theme').notNull().default('system'),
    holidayRegion: text('holiday_region').notNull().default('all'),
    customAffirmation: text('custom_affirmation'),
    dashboardLayoutJson: text('dashboard_layout_json').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [uniqueIndex('settings_user_id_uidx').on(table.userId)],
);

export const tasks = sqliteTable(
  'tasks',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    notes: text('notes'),
    priority: text('priority').notNull().default('medium'), // low | medium | high
    category: text('category').notNull().default('Personal'),
    status: text('status').notNull().default('todo'), // todo | in_progress | done
    scheduledDate: text('scheduled_date'), // YYYY-MM-DD
    dueDate: text('due_date'), // YYYY-MM-DD
    isTopPriority: integer('is_top_priority', { mode: 'boolean' }).notNull().default(false),
    topPriorityRank: integer('top_priority_rank'), // 1..3
    completedAt: text('completed_at'),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('tasks_scheduled_status_idx').on(table.scheduledDate, table.status),
    index('tasks_due_date_idx').on(table.dueDate),
    index('tasks_status_priority_idx').on(table.status, table.priority),
  ],
);

export const dailyPlans = sqliteTable(
  'daily_plans',
  {
    id: text('id').primaryKey(),
    date: text('date').notNull(), // YYYY-MM-DD
    highlights: text('highlights').notNull().default(''),
    tomorrowPrioritiesJson: text('tomorrow_priorities_json').notNull().default('[]'),
    notes: text('notes').notNull().default(''),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [uniqueIndex('daily_plans_date_uidx').on(table.date)],
);

export const dailyTimeBlocks = sqliteTable(
  'daily_time_blocks',
  {
    id: text('id').primaryKey(),
    date: text('date').notNull(), // YYYY-MM-DD
    startTime: text('start_time').notNull(), // HH:mm
    endTime: text('end_time').notNull(), // HH:mm
    title: text('title').notNull(),
    category: text('category').notNull().default('Focus'),
    taskId: text('task_id').references(() => tasks.id, { onDelete: 'set null' }),
    completed: integer('completed', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('daily_time_blocks_date_start_idx').on(table.date, table.startTime)],
);

export const events = sqliteTable(
  'events',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    description: text('description'),
    category: text('category').notNull().default('Personal'),
    color: text('color').notNull().default('#2E5E4E'),
    startDate: text('start_date').notNull(), // YYYY-MM-DD
    endDate: text('end_date').notNull(), // YYYY-MM-DD
    startTime: text('start_time'), // HH:mm
    endTime: text('end_time'), // HH:mm
    allDay: integer('all_day', { mode: 'boolean' }).notNull().default(false),
    recurrence: text('recurrence').notNull().default('none'), // none | daily | weekly | monthly | yearly
    recurrenceUntil: text('recurrence_until'), // YYYY-MM-DD
    reminderMinutes: integer('reminder_minutes'),
    location: text('location'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('events_date_range_idx').on(table.startDate, table.endDate),
    index('events_recurrence_idx').on(table.recurrence),
  ],
);

export const holidays = sqliteTable(
  'holidays',
  {
    id: text('id').primaryKey(),
    date: text('date').notNull(), // YYYY-MM-DD
    name: text('name').notNull(),
    region: text('region').notNull().default('national'), // national | kl | selangor | custom
    isReplacement: integer('is_replacement', { mode: 'boolean' }).notNull().default(false),
    isObserved: integer('is_observed', { mode: 'boolean' }).notNull().default(true),
    notes: text('notes'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    uniqueIndex('holidays_date_name_uidx').on(table.date, table.name),
    index('holidays_date_idx').on(table.date),
    index('holidays_region_observed_idx').on(table.region, table.isObserved),
  ],
);

export const goals = sqliteTable(
  'goals',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    category: text('category').notNull().default('personal'), // personal | health | financial | learning | family
    horizon: text('horizon').notNull().default('annual'), // annual | quarterly | monthly
    year: integer('year').notNull().default(2027),
    quarter: integer('quarter'), // 1..4
    month: integer('month'), // 1..12
    startDate: text('start_date'), // YYYY-MM-DD
    targetDate: text('target_date'), // YYYY-MM-DD
    status: text('status').notNull().default('not_started'), // not_started | in_progress | completed | paused
    progressMode: text('progress_mode').notNull().default('auto'), // auto | manual
    manualProgress: integer('manual_progress').notNull().default(0), // 0..100
    notes: text('notes').notNull().default(''),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('goals_horizon_status_idx').on(table.horizon, table.status),
    index('goals_category_idx').on(table.category),
  ],
);

export const goalMilestones = sqliteTable(
  'goal_milestones',
  {
    id: text('id').primaryKey(),
    goalId: text('goal_id')
      .notNull()
      .references(() => goals.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    completed: integer('completed', { mode: 'boolean' }).notNull().default(false),
    dueDate: text('due_date'), // YYYY-MM-DD
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('goal_milestones_goal_sort_idx').on(table.goalId, table.sortOrder)],
);

export const habits = sqliteTable(
  'habits',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    category: text('category').notNull().default('Health'),
    color: text('color').notNull().default('#2E5E4E'),
    icon: text('icon').notNull().default('check-circle'),
    frequencyType: text('frequency_type').notNull().default('daily'), // daily | weekly
    targetPerWeek: integer('target_per_week').notNull().default(7),
    archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('habits_archived_sort_idx').on(table.archived, table.sortOrder)],
);

export const habitLogs = sqliteTable(
  'habit_logs',
  {
    id: text('id').primaryKey(),
    habitId: text('habit_id')
      .notNull()
      .references(() => habits.id, { onDelete: 'cascade' }),
    date: text('date').notNull(), // YYYY-MM-DD
    completed: integer('completed', { mode: 'boolean' }).notNull().default(true),
    count: integer('count').notNull().default(1),
    note: text('note'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    uniqueIndex('habit_logs_habit_date_uidx').on(table.habitId, table.date),
    index('habit_logs_date_idx').on(table.date),
  ],
);

export const journalEntries = sqliteTable(
  'journal_entries',
  {
    id: text('id').primaryKey(),
    date: text('date').notNull(), // YYYY-MM-DD
    title: text('title').notNull().default(''),
    contentMarkdown: text('content_markdown').notNull().default(''),
    mood: integer('mood'), // 1..5
    gratitudeJson: text('gratitude_json').notNull().default('[]'),
    reflection: text('reflection').notNull().default(''),
    memorableMoments: text('memorable_moments').notNull().default(''),
    lessonsLearned: text('lessons_learned').notNull().default(''),
    tagsJson: text('tags_json').notNull().default('[]'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    uniqueIndex('journal_entries_date_uidx').on(table.date),
    index('journal_entries_mood_date_idx').on(table.mood, table.date),
  ],
);

export const expenseCategories = sqliteTable(
  'expense_categories',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    color: text('color').notNull().default('#2E5E4E'),
    icon: text('icon').notNull().default('tag'),
    sortOrder: integer('sort_order').notNull().default(0),
    isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [uniqueIndex('expense_categories_name_uidx').on(table.name)],
);

export const incomes = sqliteTable(
  'incomes',
  {
    id: text('id').primaryKey(),
    date: text('date').notNull(), // YYYY-MM-DD
    month: text('month').notNull(), // YYYY-MM
    source: text('source').notNull(),
    category: text('category').notNull().default('Salary'),
    amountSen: integer('amount_sen').notNull(), // MYR integer cents
    notes: text('notes'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('incomes_month_date_idx').on(table.month, table.date)],
);

export const expenses = sqliteTable(
  'expenses',
  {
    id: text('id').primaryKey(),
    date: text('date').notNull(), // YYYY-MM-DD
    month: text('month').notNull(), // YYYY-MM
    categoryId: text('category_id')
      .notNull()
      .references(() => expenseCategories.id, { onDelete: 'restrict' }),
    description: text('description').notNull(),
    amountSen: integer('amount_sen').notNull(), // MYR integer cents
    paymentMethod: text('payment_method').notNull().default('Card'),
    notes: text('notes'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('expenses_month_category_idx').on(table.month, table.categoryId),
    index('expenses_date_idx').on(table.date),
  ],
);

export const monthlyBudgets = sqliteTable(
  'monthly_budgets',
  {
    id: text('id').primaryKey(),
    month: text('month').notNull(), // YYYY-MM
    categoryId: text('category_id')
      .notNull()
      .references(() => expenseCategories.id, { onDelete: 'cascade' }),
    limitSen: integer('limit_sen').notNull(), // MYR integer cents
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [uniqueIndex('monthly_budgets_month_category_uidx').on(table.month, table.categoryId)],
);

export const monthlyReviews = sqliteTable(
  'monthly_reviews',
  {
    id: text('id').primaryKey(),
    month: text('month').notNull(), // YYYY-MM (2027-01..2027-12)
    achievements: text('achievements').notNull().default(''),
    goalsSummary: text('goals_summary').notNull().default(''),
    memorableMoments: text('memorable_moments').notNull().default(''),
    challenges: text('challenges').notNull().default(''),
    improvements: text('improvements').notNull().default(''),
    nextMonthFocus: text('next_month_focus').notNull().default(''),
    rating: integer('rating'), // 1..10
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [uniqueIndex('monthly_reviews_month_uidx').on(table.month)],
);

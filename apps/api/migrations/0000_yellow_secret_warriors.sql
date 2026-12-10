CREATE TABLE `daily_plans` (
	`id` text PRIMARY KEY NOT NULL,
	`date` text NOT NULL,
	`highlights` text DEFAULT '' NOT NULL,
	`tomorrow_priorities_json` text DEFAULT '[]' NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `daily_plans_date_uidx` ON `daily_plans` (`date`);--> statement-breakpoint
CREATE TABLE `daily_time_blocks` (
	`id` text PRIMARY KEY NOT NULL,
	`date` text NOT NULL,
	`start_time` text NOT NULL,
	`end_time` text NOT NULL,
	`title` text NOT NULL,
	`category` text DEFAULT 'Focus' NOT NULL,
	`task_id` text,
	`completed` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`task_id`) REFERENCES `tasks`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `daily_time_blocks_date_start_idx` ON `daily_time_blocks` (`date`,`start_time`);--> statement-breakpoint
CREATE TABLE `events` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`category` text DEFAULT 'Personal' NOT NULL,
	`color` text DEFAULT '#2E5E4E' NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text NOT NULL,
	`start_time` text,
	`end_time` text,
	`all_day` integer DEFAULT false NOT NULL,
	`recurrence` text DEFAULT 'none' NOT NULL,
	`recurrence_until` text,
	`reminder_minutes` integer,
	`location` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `events_date_range_idx` ON `events` (`start_date`,`end_date`);--> statement-breakpoint
CREATE INDEX `events_recurrence_idx` ON `events` (`recurrence`);--> statement-breakpoint
CREATE TABLE `expense_categories` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`color` text DEFAULT '#2E5E4E' NOT NULL,
	`icon` text DEFAULT 'tag' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`is_archived` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `expense_categories_name_uidx` ON `expense_categories` (`name`);--> statement-breakpoint
CREATE TABLE `expenses` (
	`id` text PRIMARY KEY NOT NULL,
	`date` text NOT NULL,
	`month` text NOT NULL,
	`category_id` text NOT NULL,
	`description` text NOT NULL,
	`amount_sen` integer NOT NULL,
	`payment_method` text DEFAULT 'Card' NOT NULL,
	`notes` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `expense_categories`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `expenses_month_category_idx` ON `expenses` (`month`,`category_id`);--> statement-breakpoint
CREATE INDEX `expenses_date_idx` ON `expenses` (`date`);--> statement-breakpoint
CREATE TABLE `goal_milestones` (
	`id` text PRIMARY KEY NOT NULL,
	`goal_id` text NOT NULL,
	`title` text NOT NULL,
	`completed` integer DEFAULT false NOT NULL,
	`due_date` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`goal_id`) REFERENCES `goals`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `goal_milestones_goal_sort_idx` ON `goal_milestones` (`goal_id`,`sort_order`);--> statement-breakpoint
CREATE TABLE `goals` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`category` text DEFAULT 'personal' NOT NULL,
	`horizon` text DEFAULT 'annual' NOT NULL,
	`year` integer DEFAULT 2027 NOT NULL,
	`quarter` integer,
	`month` integer,
	`start_date` text,
	`target_date` text,
	`status` text DEFAULT 'not_started' NOT NULL,
	`progress_mode` text DEFAULT 'auto' NOT NULL,
	`manual_progress` integer DEFAULT 0 NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `goals_horizon_status_idx` ON `goals` (`horizon`,`status`);--> statement-breakpoint
CREATE INDEX `goals_category_idx` ON `goals` (`category`);--> statement-breakpoint
CREATE TABLE `habit_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`habit_id` text NOT NULL,
	`date` text NOT NULL,
	`completed` integer DEFAULT true NOT NULL,
	`count` integer DEFAULT 1 NOT NULL,
	`note` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`habit_id`) REFERENCES `habits`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `habit_logs_habit_date_uidx` ON `habit_logs` (`habit_id`,`date`);--> statement-breakpoint
CREATE INDEX `habit_logs_date_idx` ON `habit_logs` (`date`);--> statement-breakpoint
CREATE TABLE `habits` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`category` text DEFAULT 'Health' NOT NULL,
	`color` text DEFAULT '#2E5E4E' NOT NULL,
	`icon` text DEFAULT 'check-circle' NOT NULL,
	`frequency_type` text DEFAULT 'daily' NOT NULL,
	`target_per_week` integer DEFAULT 7 NOT NULL,
	`archived` integer DEFAULT false NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `habits_archived_sort_idx` ON `habits` (`archived`,`sort_order`);--> statement-breakpoint
CREATE TABLE `holidays` (
	`id` text PRIMARY KEY NOT NULL,
	`date` text NOT NULL,
	`name` text NOT NULL,
	`region` text DEFAULT 'national' NOT NULL,
	`is_replacement` integer DEFAULT false NOT NULL,
	`is_observed` integer DEFAULT true NOT NULL,
	`notes` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `holidays_date_name_uidx` ON `holidays` (`date`,`name`);--> statement-breakpoint
CREATE INDEX `holidays_date_idx` ON `holidays` (`date`);--> statement-breakpoint
CREATE INDEX `holidays_region_observed_idx` ON `holidays` (`region`,`is_observed`);--> statement-breakpoint
CREATE TABLE `incomes` (
	`id` text PRIMARY KEY NOT NULL,
	`date` text NOT NULL,
	`month` text NOT NULL,
	`source` text NOT NULL,
	`category` text DEFAULT 'Salary' NOT NULL,
	`amount_sen` integer NOT NULL,
	`notes` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `incomes_month_date_idx` ON `incomes` (`month`,`date`);--> statement-breakpoint
CREATE TABLE `journal_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`date` text NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`content_markdown` text DEFAULT '' NOT NULL,
	`mood` integer,
	`gratitude_json` text DEFAULT '[]' NOT NULL,
	`reflection` text DEFAULT '' NOT NULL,
	`memorable_moments` text DEFAULT '' NOT NULL,
	`lessons_learned` text DEFAULT '' NOT NULL,
	`tags_json` text DEFAULT '[]' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `journal_entries_date_uidx` ON `journal_entries` (`date`);--> statement-breakpoint
CREATE INDEX `journal_entries_mood_date_idx` ON `journal_entries` (`mood`,`date`);--> statement-breakpoint
CREATE TABLE `monthly_budgets` (
	`id` text PRIMARY KEY NOT NULL,
	`month` text NOT NULL,
	`category_id` text NOT NULL,
	`limit_sen` integer NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `expense_categories`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `monthly_budgets_month_category_uidx` ON `monthly_budgets` (`month`,`category_id`);--> statement-breakpoint
CREATE TABLE `monthly_reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`month` text NOT NULL,
	`achievements` text DEFAULT '' NOT NULL,
	`goals_summary` text DEFAULT '' NOT NULL,
	`memorable_moments` text DEFAULT '' NOT NULL,
	`challenges` text DEFAULT '' NOT NULL,
	`improvements` text DEFAULT '' NOT NULL,
	`next_month_focus` text DEFAULT '' NOT NULL,
	`rating` integer,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `monthly_reviews_month_uidx` ON `monthly_reviews` (`month`);--> statement-breakpoint
CREATE TABLE `settings` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`timezone` text DEFAULT 'Asia/Kuala_Lumpur' NOT NULL,
	`currency` text DEFAULT 'MYR' NOT NULL,
	`theme` text DEFAULT 'system' NOT NULL,
	`holiday_region` text DEFAULT 'all' NOT NULL,
	`custom_affirmation` text,
	`dashboard_layout_json` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `settings_user_id_uidx` ON `settings` (`user_id`);--> statement-breakpoint
CREATE TABLE `tasks` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`notes` text,
	`priority` text DEFAULT 'medium' NOT NULL,
	`category` text DEFAULT 'Personal' NOT NULL,
	`status` text DEFAULT 'todo' NOT NULL,
	`scheduled_date` text,
	`due_date` text,
	`is_top_priority` integer DEFAULT false NOT NULL,
	`top_priority_rank` integer,
	`completed_at` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `tasks_scheduled_status_idx` ON `tasks` (`scheduled_date`,`status`);--> statement-breakpoint
CREATE INDEX `tasks_due_date_idx` ON `tasks` (`due_date`);--> statement-breakpoint
CREATE INDEX `tasks_status_priority_idx` ON `tasks` (`status`,`priority`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`display_name` text NOT NULL,
	`passphrase_hash` text NOT NULL,
	`passphrase_salt` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);

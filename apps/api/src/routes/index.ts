import { Hono } from 'hono';
import { DEFAULT_TIMEZONE, nowUTCISO, todayMYT, type HealthResponse } from '@myplanner/shared';
import type { AppEnv } from '../env';
import { createAuthRoutes } from './auth';
import { createBackupRoutes } from './backup';
import { createDailyPlansRoutes } from './daily-plans';
import { createDashboardRoutes } from './dashboard';
import { createEventsRoutes } from './events';
import { createFinanceRoutes } from './finance';
import { createGoalsRoutes } from './goals';
import { createHabitsRoutes } from './habits';
import { createHolidaysRoutes } from './holidays';
import { createJournalRoutes } from './journal';
import { createReviewsRoutes } from './reviews';
import { createSettingsRoutes } from './settings';
import { createTasksRoutes } from './tasks';

export function createApiRoutes() {
  return new Hono<AppEnv>()
    .basePath('/api')
    .get('/health', (c) => {
      const tz = c.env?.DEFAULT_TIMEZONE ?? DEFAULT_TIMEZONE;
      const payload: HealthResponse = {
        status: 'ok',
        service: 'myplanner-2027-api',
        version: '0.1.0',
        timezone: tz,
        todayMYT: todayMYT(new Date(), tz),
        timestampUTC: nowUTCISO(),
      };
      return c.json(payload);
    })
    .route('/auth', createAuthRoutes())
    .route('/settings', createSettingsRoutes())
    .route('/dashboard', createDashboardRoutes())
    .route('/tasks', createTasksRoutes())
    .route('/daily-plans', createDailyPlansRoutes())
    .route('/events', createEventsRoutes())
    .route('/holidays', createHolidaysRoutes())
    .route('/goals', createGoalsRoutes())
    .route('/habits', createHabitsRoutes())
    .route('/journal', createJournalRoutes())
    .route('/reviews', createReviewsRoutes())
    .route('/finance', createFinanceRoutes())
    .route('/backup', createBackupRoutes());
}

export type AppType = ReturnType<typeof createApiRoutes>;

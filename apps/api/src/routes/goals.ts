import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import {
  createGoalSchema,
  createMilestoneSchema,
  listGoalsQuerySchema,
  updateGoalSchema,
  updateMilestoneSchema,
} from '@myplanner/shared';
import type { AppEnv } from '../env';
import { createDb } from '../db';
import { requireAuth } from '../middleware/auth';
import {
  createGoal,
  createMilestone,
  deleteGoal,
  deleteMilestone,
  getGoalById,
  listGoalsWithMilestones,
  updateGoal,
  updateMilestone,
} from '../repositories/goals.repo';

export function createGoalsRoutes() {
  return new Hono<AppEnv>()
    .use('*', requireAuth)
    .get('/', zValidator('query', listGoalsQuerySchema), async (c) => {
      const db = createDb(c.env.DB);
      const query = c.req.valid('query');
      const items = await listGoalsWithMilestones(db, query);
      return c.json({ goals: items });
    })
    .post('/', zValidator('json', createGoalSchema), async (c) => {
      const db = createDb(c.env.DB);
      const body = c.req.valid('json');
      const goal = await createGoal(db, body);
      return c.json({ goal }, 201);
    })
    .get('/:id', async (c) => {
      const db = createDb(c.env.DB);
      const goal = await getGoalById(db, c.req.param('id'));
      if (!goal) return c.json({ error: 'Goal not found' }, 404);
      return c.json({ goal });
    })
    .patch('/:id', zValidator('json', updateGoalSchema), async (c) => {
      const db = createDb(c.env.DB);
      const body = c.req.valid('json');
      const goal = await updateGoal(db, c.req.param('id'), body);
      if (!goal) return c.json({ error: 'Goal not found' }, 404);
      return c.json({ goal });
    })
    .delete('/:id', async (c) => {
      const db = createDb(c.env.DB);
      const deleted = await deleteGoal(db, c.req.param('id'));
      if (!deleted) return c.json({ error: 'Goal not found' }, 404);
      return c.json({ ok: true as const });
    })
    .post('/:id/milestones', zValidator('json', createMilestoneSchema), async (c) => {
      const db = createDb(c.env.DB);
      const goalId = c.req.param('id');
      const milestone = await createMilestone(db, goalId, c.req.valid('json'));
      if (!milestone) return c.json({ error: 'Goal not found' }, 404);
      const goal = await getGoalById(db, goalId);
      return c.json({ milestone, goal }, 201);
    })
    .patch(
      '/:id/milestones/:milestoneId',
      zValidator('json', updateMilestoneSchema),
      async (c) => {
        const db = createDb(c.env.DB);
        const goalId = c.req.param('id');
        const milestone = await updateMilestone(
          db,
          goalId,
          c.req.param('milestoneId'),
          c.req.valid('json'),
        );
        if (!milestone) return c.json({ error: 'Milestone not found' }, 404);
        const goal = await getGoalById(db, goalId);
        return c.json({ milestone, goal });
      },
    )
    .delete('/:id/milestones/:milestoneId', async (c) => {
      const db = createDb(c.env.DB);
      const goalId = c.req.param('id');
      const deleted = await deleteMilestone(db, goalId, c.req.param('milestoneId'));
      if (!deleted) return c.json({ error: 'Milestone not found' }, 404);
      const goal = await getGoalById(db, goalId);
      return c.json({ ok: true as const, goal });
    });
}

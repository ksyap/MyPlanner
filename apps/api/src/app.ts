import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { AppEnv } from './env';
import { securityHeaders } from './middleware/security';
import { createApiRoutes } from './routes';

export function createApp() {
  const app = new Hono<AppEnv>();

  app.use('*', securityHeaders);
  app.route('/', createApiRoutes());

  app.notFound(async (c) => {
    if (c.req.path.startsWith('/api')) {
      return c.json({ error: 'Not found', path: c.req.path }, 404);
    }
    if (c.env?.ASSETS) {
      return c.env.ASSETS.fetch(c.req.raw);
    }
    return c.json({ error: 'Not found' }, 404);
  });

  app.onError((err, c) => {
    if (err instanceof HTTPException) {
      return c.json({ error: err.message }, err.status);
    }
    console.error('[API Error]', err);
    return c.json({ error: 'Internal server error' }, 500);
  });

  return { app };
}

const { app } = createApp();
export { app };

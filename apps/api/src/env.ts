import type { D1Database, Fetcher } from '@cloudflare/workers-types';

export interface AppBindings {
  DB: D1Database;
  ASSETS?: Fetcher;
  APP_ENV?: string;
  DEFAULT_TIMEZONE?: string;
  SESSION_SECRET?: string;
  APP_PASSPHRASE?: string;
  CF_ACCESS_ENABLED?: string;
  CF_ACCESS_ALLOWED_EMAIL?: string;
}

export interface AppVariables {
  userId?: string;
}

export type AppEnv = {
  Bindings: AppBindings;
  Variables: AppVariables;
};

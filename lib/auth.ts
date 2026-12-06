import type { D1Database } from '@cloudflare/workers-types';
import { betterAuth } from 'better-auth';
import { database } from './sqlite.ts';
import { workerBindings } from './worker.ts';

export function adminEmail() {
  return process.env.ADMIN_EMAIL?.trim().toLowerCase();
}

export function authConfigured() {
  const origin = process.env.BETTER_AUTH_URL;
  if (!adminEmail() || (process.env.BETTER_AUTH_SECRET?.length ?? 0) < 32 || !origin || !URL.canParse(origin)) return false;
  const url = new URL(origin);
  return url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname));
}

export function createAuth(bootstrap = false, workerDb?: D1Database) {
  return betterAuth({
    appName: 'Panel de la barbería',
    database: workerDb ?? database(),
    baseURL: process.env.BETTER_AUTH_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    emailAndPassword: {
      enabled: true,
      disableSignUp: !bootstrap,
      autoSignIn: false,
      minPasswordLength: 12,
    },
    rateLimit: {
      enabled: true,
      storage: workerDb ? 'database' : 'memory',
      customRules: { '/sign-in/email': { window: 60, max: 6 } },
    },
    advanced: {
      useSecureCookies: process.env.BETTER_AUTH_URL?.startsWith('https:'),
      ipAddress: { ipAddressHeaders: [workerDb ? 'cf-connecting-ip' : 'x-real-ip'] },
    },
    telemetry: { enabled: false },
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  if (!authConfigured()) return null;
  const worker = workerBindings();
  if (worker) return createAuth(false, worker.DB);
  auth ??= createAuth();
  return auth;
}

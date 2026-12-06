import { toNextJsHandler } from 'better-auth/next-js';
import { getAuth } from '../../../../lib/auth.ts';

export const runtime = 'nodejs';

export function GET(request: Request) {
  const auth = getAuth();
  return auth ? toNextJsHandler(auth).GET(request) : new Response(null, { status: 503 });
}

export function POST(request: Request) {
  const auth = getAuth();
  return auth ? toNextJsHandler(auth).POST(request) : new Response(null, { status: 503 });
}

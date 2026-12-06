import { headers } from 'next/headers';
import { adminEmail, getAuth } from './auth.ts';

export async function getAdminSession() {
  const auth = getAuth();
  if (!auth) return null;
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user.email.toLowerCase() === adminEmail() ? session : null;
}

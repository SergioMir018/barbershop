import type { D1Database, ImagesBinding } from '@cloudflare/workers-types';
import { getCloudflareContext } from '@opennextjs/cloudflare';

export function workerBindings() {
  let env: { DB?: D1Database; IMAGES?: ImagesBinding };
  try {
    env = getCloudflareContext().env;
  } catch {
    return undefined;
  }
  if (!env.DB) throw new Error('Configura el binding DB de Cloudflare D1.');
  return { DB: env.DB, IMAGES: env.IMAGES };
}

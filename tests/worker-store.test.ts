import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import type { D1Database } from '@cloudflare/workers-types';
import { getPlatformProxy } from 'wrangler';
import { createD1ContentStore } from '../lib/content-store.ts';
import { defaultContent } from '../lib/content.ts';

test('D1 publishes content and its cover together and rejects a stale editor', async () => {
  const worker = await getPlatformProxy<{ DB: D1Database }>({ persist: false });
  try {
    const sql = await readFile(new URL('../migrations/0001_site_content.sql', import.meta.url), 'utf8');
    await worker.env.DB.prepare(sql).run();
    const store = createD1ContentStore(worker.env.DB);
    assert.deepEqual(await store.read(), { revision: 0, coverVersion: 0, content: defaultContent });

    const content = { ...defaultContent, headline: 'Contenido publicado en D1' };
    const alternate = { ...defaultContent, headline: 'Una edición de otra sesión' };
    const cover = new Uint8Array([1, 20, 50]);
    const [published, stale] = await Promise.all([
      store.publish(0, content, cover),
      store.publish(0, alternate),
    ]);

    const winner = published ?? stale;
    assert.ok(winner);
    assert.ok(published === null || stale === null);
    const otherRequest = createD1ContentStore(worker.env.DB);
    assert.deepEqual(await otherRequest.read(), winner);

    const current = await otherRequest.publish(1, content, cover);
    assert.equal(current?.coverVersion, 2);
    assert.deepEqual(await otherRequest.cover(2), cover);
    assert.equal((await store.publish(2, alternate))?.coverVersion, 2);
    assert.equal((await store.publish(3, alternate, null))?.coverVersion, 0);
    assert.equal(await otherRequest.cover(2), null);
  } finally {
    await worker.dispose();
  }
});

import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { openDatabase } from '../lib/sqlite.ts';
import { createContentStore } from '../lib/content-store.ts';

test('publishes atomically, rejects stale saves and reads back from a reopened database', () => {
  const folder = mkdtempSync(join(tmpdir(), 'barberia-db-'));
  try {
    const filename = join(folder, 'content.sqlite');
    const database = openDatabase(filename);
    try {
      const store = createContentStore(database);
      const initial = store.read();
      assert.equal(initial.revision, 0);
      assert.equal(initial.coverVersion, 0);
      assert.equal(initial.content.hours, 'Lunes a sábado\n9:00 a. m. – 5:00 p. m.\nDomingo cerrado');
      const photo = new Uint8Array([10, 20, 30]);
      const published = store.publish(0, { ...initial.content, name: 'Barbería Nueva' }, photo);
      assert.equal(published?.revision, 1);
      assert.equal(published?.coverVersion, 1);
      assert.equal(store.publish(0, initial.content, null), null);
      assert.deepEqual(store.cover(1), photo);
      assert.equal(store.publish(1, published!.content)?.coverVersion, 1);
    } finally {
      database.close();
    }
    const reopened = openDatabase(filename);
    try {
      const store = createContentStore(reopened);
      assert.equal(store.read().content.name, 'Barbería Nueva');
      assert.equal(store.read().revision, 2);
      assert.equal(store.publish(2, store.read().content, null)?.coverVersion, 0);
      assert.equal(store.cover(1), null);
    } finally {
      reopened.close();
    }
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

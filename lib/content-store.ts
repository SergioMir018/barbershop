import type { DatabaseSync } from 'node:sqlite';
import { applyContactOverrides, readContactOverrides } from './contact-env.ts';
import { defaultContent, type SiteContent } from './content.ts';
import { database } from './sqlite.ts';

type ContentRow = { revision: number; payload: string; coverVersion: number };
export type PublishedContent = { revision: number; coverVersion: number; content: SiteContent };

function fromRow(row: ContentRow): PublishedContent {
  return { revision: row.revision, coverVersion: row.coverVersion, content: JSON.parse(row.payload) as SiteContent };
}

export function createContentStore(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS site_content (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      revision INTEGER NOT NULL,
      payload TEXT NOT NULL,
      cover BLOB,
      cover_version INTEGER NOT NULL DEFAULT 0
    );
  `);
  db.prepare('INSERT OR IGNORE INTO site_content (id, revision, payload) VALUES (1, 0, ?)')
    .run(JSON.stringify(defaultContent));

  return {
    read(): PublishedContent {
      const row = db.prepare('SELECT revision, payload, cover_version AS coverVersion FROM site_content WHERE id = 1').get();
      return fromRow(row as ContentRow);
    },
    publish(revision: number, content: SiteContent, cover?: Uint8Array | null): PublishedContent | null {
      const keepPhoto = cover === undefined ? 1 : 0;
      const coverVersion = cover ? revision + 1 : 0;
      const row = db.prepare(`
        UPDATE site_content
        SET revision = revision + 1, payload = ?,
            cover = CASE WHEN ? THEN cover ELSE ? END,
            cover_version = CASE WHEN ? THEN cover_version ELSE ? END
        WHERE id = 1 AND revision = ?
        RETURNING revision, payload, cover_version AS coverVersion
      `).get(JSON.stringify(content), keepPhoto, cover ?? null, keepPhoto, coverVersion, revision);
      return row ? fromRow(row as ContentRow) : null;
    },
    cover(version: number): Uint8Array | null {
      const row = db.prepare('SELECT cover FROM site_content WHERE id = 1 AND cover_version = ?').get(version);
      return (row?.cover as Uint8Array | null | undefined) ?? null;
    },
  };
}

let store: ReturnType<typeof createContentStore> | undefined;

export function contentStore() {
  store ??= createContentStore(database());
  return store;
}

export function readPublicContent(): PublishedContent & { coordinates?: string } {
  const published = contentStore().read();
  const overrides = readContactOverrides();
  return { ...published, content: applyContactOverrides(published.content, overrides), coordinates: overrides.coordinates };
}

export function coverUrl(version: number) {
  return version ? `/media/portada/${version}` : '/portada.webp';
}

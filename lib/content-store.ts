import type { D1Database } from '@cloudflare/workers-types';
import type { DatabaseSync } from 'node:sqlite';
import { applyContactOverrides, readContactOverrides } from './contact-env.ts';
import { defaultContent, type SiteContent } from './content.ts';
import { database } from './sqlite.ts';
import { workerBindings } from './worker.ts';

type ContentRow = { revision: number; payload: string; coverVersion: number };
export type PublishedContent = { revision: number; coverVersion: number; content: SiteContent };

function fromRow(row: ContentRow): PublishedContent {
  return { revision: row.revision, coverVersion: row.coverVersion, content: JSON.parse(row.payload) as SiteContent };
}

const seedContent = 'INSERT OR IGNORE INTO site_content (id, revision, payload) VALUES (1, 0, ?)';
const selectContent = 'SELECT revision, payload, cover_version AS coverVersion FROM site_content WHERE id = 1';
const selectCover = 'SELECT cover FROM site_content WHERE id = 1 AND cover_version = ?';
const updateContent = `
  UPDATE site_content
  SET revision = revision + 1, payload = ?,
      cover = CASE WHEN ? THEN cover ELSE ? END,
      cover_version = CASE WHEN ? THEN cover_version ELSE ? END
  WHERE id = 1 AND revision = ?
  RETURNING revision, payload, cover_version AS coverVersion
`;
const seedPayload = JSON.stringify(defaultContent);

function publishValues(revision: number, content: SiteContent, cover?: Uint8Array | null) {
  const keepPhoto = cover === undefined ? 1 : 0;
  return [JSON.stringify(content), keepPhoto, cover ?? null, keepPhoto, cover ? revision + 1 : 0, revision] as const;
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
  db.prepare(seedContent).run(seedPayload);

  return {
    read(): PublishedContent {
      const row = db.prepare(selectContent).get();
      return fromRow(row as ContentRow);
    },
    publish(revision: number, content: SiteContent, cover?: Uint8Array | null): PublishedContent | null {
      const row = db.prepare(updateContent).get(...publishValues(revision, content, cover));
      return row ? fromRow(row as ContentRow) : null;
    },
    cover(version: number): Uint8Array | null {
      const row = db.prepare(selectCover).get(version);
      return (row?.cover as Uint8Array | null | undefined) ?? null;
    },
  };
}

export function createD1ContentStore(db: D1Database) {
  return {
    async read(): Promise<PublishedContent> {
      const row = await db.prepare(selectContent).first<ContentRow>();
      return row ? fromRow(row) : { revision: 0, coverVersion: 0, content: defaultContent };
    },
    async publish(revision: number, content: SiteContent, cover?: Uint8Array | null): Promise<PublishedContent | null> {
      const [payload, keepPhoto, image, , coverVersion] = publishValues(revision, content, cover);
      const [, update] = await db.batch<ContentRow>([
        db.prepare(seedContent).bind(seedPayload),
        db.prepare(updateContent).bind(payload, keepPhoto, image ? Uint8Array.from(image).buffer : null, keepPhoto, coverVersion, revision),
      ]);
      const row = update.results[0];
      return row ? fromRow(row) : null;
    },
    async cover(version: number): Promise<Uint8Array | null> {
      const bytes = await db.prepare(selectCover).bind(version).first<number[]>('cover');
      return bytes ? Uint8Array.from(bytes) : null;
    },
  };
}

let store: ReturnType<typeof createContentStore> | undefined;

export function contentStore() {
  const worker = workerBindings();
  if (worker) return createD1ContentStore(worker.DB);
  store ??= createContentStore(database());
  return store;
}

export async function readPublicContent(): Promise<PublishedContent & { coordinates?: string }> {
  const published = await contentStore().read();
  const overrides = readContactOverrides();
  return { ...published, content: applyContactOverrides(published.content, overrides), coordinates: overrides.coordinates };
}

export function coverUrl(version: number) {
  return version ? `/media/portada/${version}` : '/portada.webp';
}

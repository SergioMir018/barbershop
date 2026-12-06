import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function openDatabase(filename: string) {
  if (filename !== ':memory:') mkdirSync(dirname(resolve(filename)), { recursive: true });
  const database = new DatabaseSync(filename, { timeout: 5_000 });
  database.exec('PRAGMA journal_mode = WAL');
  return database;
}

const shared = globalThis as typeof globalThis & { barberiaDatabase?: DatabaseSync };

export function database() {
  shared.barberiaDatabase ??= openDatabase(process.env.DATABASE_PATH || '.data/barberia.sqlite');
  return shared.barberiaDatabase;
}

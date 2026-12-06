import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm, rmdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Writable } from 'node:stream';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { hashPassword } from 'better-auth/crypto';
import { getMigrations } from 'better-auth/db/migration';
import { adminEmail, authConfigured, createAuth } from '../lib/auth.ts';
import { database } from '../lib/sqlite.ts';

async function readPassword() {
  if (!process.stdin.isTTY) throw new Error('Ejecuta el comando en una terminal interactiva.');
  let hidden = false;
  const output = new Writable({
    write(chunk, _encoding, callback) {
      if (!hidden) process.stdout.write(chunk);
      callback();
    },
  });
  const input = createInterface({ input: process.stdin, output, terminal: true, historySize: 0 });
  try {
    hidden = true;
    process.stdout.write('Contraseña del administrador (12 caracteres o más): ');
    const password = await input.question('');
    process.stdout.write('\nRepite la contraseña: ');
    const confirmation = await input.question('');
    process.stdout.write('\n');
    if (password.length < 12 || password !== confirmation) {
      throw new Error('La contraseña debe tener al menos 12 caracteres y coincidir en ambos campos.');
    }
    return password;
  } finally {
    input.close();
  }
}

function sqlText(value: string) {
  return `'${value.replaceAll("'", "''")}'`;
}

async function setupD1(email: string, target: '--local' | '--remote') {
  const password = await readPassword();
  const hash = sqlText(await hashPassword(password));
  const emailValue = sqlText(email);
  const now = sqlText(new Date().toISOString());
  const sql = `
    INSERT OR IGNORE INTO "user" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt")
    VALUES (${sqlText(randomUUID())}, 'Administrador', ${emailValue}, 0, ${now}, ${now});

    INSERT INTO "account" ("id", "accountId", "providerId", "userId", "password", "createdAt", "updatedAt")
    SELECT ${sqlText(randomUUID())}, u."id", 'credential', u."id", ${hash}, ${now}, ${now}
    FROM "user" u
    WHERE u."email" = ${emailValue} AND NOT EXISTS (
      SELECT 1 FROM "account" a WHERE a."userId" = u."id" AND a."providerId" = 'credential'
    );
  `;

  const directory = await mkdtemp(join(tmpdir(), 'barberia-admin-'));
  const file = join(directory, 'admin.sql');
  try {
    await writeFile(file, sql, { mode: 0o600 });
    const wrangler = fileURLToPath(new URL('../node_modules/wrangler/bin/wrangler.js', import.meta.url));
    execFileSync(process.execPath, [wrangler, 'd1', 'execute', 'DB', target, '--file', file, '--yes'], { stdio: 'pipe' });
    process.stdout.write('El administrador de D1 está listo. Inicia sesión en /admin.\n');
  } catch {
    throw new Error('No se pudo aprovisionar la cuenta en D1. Comprueba la sesión de Wrangler, el binding DB y las migraciones.');
  } finally {
    await rm(file, { force: true });
    await rmdir(directory);
  }
}

async function main() {
  const { values } = parseArgs({
    options: {
      d1: { type: 'boolean' },
      local: { type: 'boolean' },
      remote: { type: 'boolean' },
      email: { type: 'string' },
    },
  });
  if (values.d1) {
    const email = values.email?.trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || Boolean(values.local) === Boolean(values.remote)) {
      throw new Error('Usa --d1 --local o --d1 --remote y completa --email con el correo del administrador.');
    }
    await setupD1(email, values.remote ? '--remote' : '--local');
    return;
  }

  const email = adminEmail();
  if (!authConfigured() || !email || (process.env.BETTER_AUTH_SECRET?.length ?? 0) < 32) {
    throw new Error('Configura ADMIN_EMAIL, BETTER_AUTH_URL y BETTER_AUTH_SECRET (mínimo 32 caracteres) en .env.local.');
  }
  const auth = createAuth(true);
  const { runMigrations } = await getMigrations(auth.options);
  await runMigrations();
  const existing = database().prepare('SELECT 1 FROM "user" WHERE email = ?').get(email);
  if (existing) {
    process.stdout.write('La cuenta de administración ya existe.\n');
    return;
  }
  const password = await readPassword();
  await auth.api.signUpEmail({ body: { email, password, name: 'Administrador' } });
  process.stdout.write('Cuenta creada. Inicia sesión en /admin.\n');
}

try {
  await main();
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : 'No se pudo crear la cuenta.'}\n`);
  process.exitCode = 1;
}

import { Writable } from 'node:stream';
import { createInterface } from 'node:readline/promises';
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

async function main() {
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

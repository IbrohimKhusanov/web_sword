import argon2 from 'argon2';
import pg from 'pg';
import { emitKeypressEvents } from 'node:readline';

const adminEmail = process.argv[2]?.trim().toLowerCase();
if (!adminEmail || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(adminEmail)) {
  console.error('Usage: node scripts/set-admin-password.mjs <admin-email>');
  process.exit(1);
}
const databaseUrl = process.env.DATABASE_URL?.trim();

if (!databaseUrl) {
  console.error('DATABASE_URL must be set to the Neon database connection string.');
  process.exit(1);
}
if (new URL(databaseUrl).hostname.includes('-pooler')) {
  console.error('Use the direct Neon connection string (without -pooler) for this one-time update.');
  process.exit(1);
}

async function readPassword() {
  if (!process.stdin.isTTY) {
    const chunks = [];
    for await (const chunk of process.stdin) chunks.push(Buffer.from(chunk));
    return Buffer.concat(chunks).toString('utf8').replace(/\r?\n$/, '');
  }

  emitKeypressEvents(process.stdin);
  process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdout.write('New admin password (input hidden): ');

  return await new Promise((resolve, reject) => {
    let password = '';
    const onKeypress = (character, key = {}) => {
      if (key.ctrl && key.name === 'c') {
        process.stdin.off('keypress', onKeypress);
        process.stdin.setRawMode(false);
        process.stdout.write('\n');
        reject(new Error('Password entry cancelled.'));
        return;
      }
      if (key.name === 'return' || key.name === 'enter') {
        process.stdin.off('keypress', onKeypress);
        process.stdin.setRawMode(false);
        process.stdin.pause();
        process.stdout.write('\n');
        resolve(password);
        return;
      }
      if (key.name === 'backspace') {
        password = Array.from(password).slice(0, -1).join('');
        return;
      }
      if (character && !key.ctrl && !key.meta) password += character;
    };
    process.stdin.on('keypress', onKeypress);
  });
}

const password = await readPassword();
if (Buffer.byteLength(password, 'utf8') < 16 || Buffer.byteLength(password, 'utf8') > 1024) {
  console.error('Password must contain 16–1024 UTF-8 bytes.');
  process.exit(1);
}

const passwordHash = await argon2.hash(password, {
  type: argon2.argon2id,
  memoryCost: 65_536,
  timeCost: 3,
  parallelism: 1,
});
const pool = new pg.Pool({ connectionString: databaseUrl, max: 1 });

try {
  const result = await pool.query(
    `UPDATE public.users
       SET password_hash = $1, updated_at = now()
     WHERE lower(email) = lower($2)
       AND role = 'ADMIN'
       AND is_active = true
     RETURNING id`,
    [passwordHash, adminEmail]
  );

  if (result.rowCount !== 1) {
    throw new Error('Expected exactly one active ADMIN account with the configured email.');
  }

  console.log('Administrator password hash updated successfully.');
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Password update failed.');
  process.exitCode = 1;
} finally {
  await pool.end();
}


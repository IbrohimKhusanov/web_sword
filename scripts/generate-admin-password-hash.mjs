#!/usr/bin/env node
/**
 * Generate an Argon2id password hash for ADMIN_PASSWORD_HASH (Vercel Env Var).
 *
 * Usage:
 *   npm run generate-admin-password-hash
 *   # or: node scripts/generate-admin-password-hash.mjs
 *
 * Security guarantees:
 * - Reads password invisibly from stdin without echoing characters.
 * - Rejects passing passwords via command-line arguments.
 * - Enforces a minimum length of 12 characters and confirmation match.
 * - Does not write passwords or hashes to disk or logs.
 * - Prints only the Argon2id hash to stdout (instructions go to stderr).
 */
import argon2 from 'argon2';

const MIN_PASSWORD_LENGTH = 12;

if (process.argv.length > 2) {
  console.error('Ошибка: не передавайте пароль в аргументах командной строки. Запустите скрипт без параметров.');
  process.exit(1);
}

let nonTtyBuffer = '';
let nonTtyEnded = false;

async function readNonTtyLine(promptText) {
  process.stderr.write(promptText);
  return await new Promise((resolve, reject) => {
    const consumeBufferedLine = () => {
      const idx = nonTtyBuffer.indexOf('\n');
      if (idx !== -1) {
        const line = nonTtyBuffer.slice(0, idx).replace(/\r$/, '');
        nonTtyBuffer = nonTtyBuffer.slice(idx + 1);
        cleanup();
        resolve(line);
        return true;
      }
      if (nonTtyEnded) {
        const line = nonTtyBuffer.replace(/\r?\n$/, '');
        nonTtyBuffer = '';
        cleanup();
        resolve(line);
        return true;
      }
      return false;
    };

    const onData = (chunk) => {
      nonTtyBuffer += chunk;
      consumeBufferedLine();
    };
    const onEnd = () => {
      nonTtyEnded = true;
      consumeBufferedLine();
    };
    const onErr = (err) => {
      cleanup();
      reject(err);
    };
    const cleanup = () => {
      process.stdin.off('data', onData);
      process.stdin.off('end', onEnd);
      process.stdin.off('error', onErr);
    };

    if (consumeBufferedLine()) return;
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', onData);
    process.stdin.on('end', onEnd);
    process.stdin.on('error', onErr);
    process.stdin.resume();
  });
}

async function readHiddenLine(promptText) {
  if (!process.stdin.isTTY) {
    return await readNonTtyLine(promptText);
  }

  process.stderr.write(promptText);
  return await new Promise((resolve, reject) => {
    const stdin = process.stdin;
    const wasRaw = stdin.isRaw;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');

    let value = '';

    const cleanup = () => {
      stdin.off('data', onData);
      stdin.off('error', onErr);
      try {
        stdin.setRawMode(Boolean(wasRaw));
      } catch {
        // Ignore
      }
      stdin.pause();
    };

    const onErr = (err) => {
      cleanup();
      reject(err);
    };

    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === '\u0003') {
          process.stderr.write('\nОтменено.\n');
          cleanup();
          process.exit(130);
        } else if (ch === '\r' || ch === '\n') {
          process.stderr.write('\n');
          cleanup();
          resolve(value);
          return;
        } else if (ch === '\u007f' || ch === '\b') {
          if (value.length > 0) {
            value = value.slice(0, -1);
          }
        } else if (ch >= ' ') {
          value += ch;
        }
      }
    };

    stdin.on('data', onData);
    stdin.on('error', onErr);
  });
}

async function main() {
  console.error('Генерация Argon2id-хеша для ADMIN_PASSWORD_HASH (ввод скрыт, минимум 12 символов).');
  const password = await readHiddenLine('Введите пароль администратора: ');

  if (password.length < MIN_PASSWORD_LENGTH) {
    console.error(`Ошибка: длина пароля должна быть не менее ${MIN_PASSWORD_LENGTH} символов.`);
    process.exit(1);
  }

  const confirm = await readHiddenLine('Повторите пароль администратора: ');
  if (password !== confirm) {
    console.error('Ошибка: пароли не совпадают.');
    process.exit(1);
  }

  const hash = await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });

  console.error('\nСкопируйте строку ниже и вставьте в переменную ADMIN_PASSWORD_HASH в Vercel:');
  process.stdout.write(`${hash}\n`);
}

main().catch((err) => {
  console.error('Ошибка генерации хеша:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});

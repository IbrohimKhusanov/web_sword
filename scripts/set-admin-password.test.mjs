import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

test('admin password utility requires an explicit email before DB access', () => {
  const script = fileURLToPath(new URL('./set-admin-password.mjs', import.meta.url));
  const result = spawnSync(process.execPath, [script], {
    encoding: 'utf8',
    env: { ...process.env, DATABASE_URL: '' },
  });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /Usage: node scripts\/set-admin-password\.mjs <admin-email>/);
  assert.doesNotMatch(result.stderr, /DATABASE_URL must be set/);
});

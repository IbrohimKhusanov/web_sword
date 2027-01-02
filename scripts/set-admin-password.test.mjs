import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAdminEmail } from './adminEmail.mjs';

test('admin password utility requires a valid explicit email', () => {
  assert.equal(parseAdminEmail(undefined), null);
  assert.equal(parseAdminEmail(''), null);
  assert.equal(parseAdminEmail('not-an-email'), null);
  assert.equal(parseAdminEmail('  ADMIN@example.com '), 'admin@example.com');
});

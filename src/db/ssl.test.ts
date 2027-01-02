import test from 'node:test';
import assert from 'node:assert/strict';
import { getSqlSslConfig } from './ssl';

test('SQL SSL verifies server certificates by default', () => {
  assert.deepEqual(getSqlSslConfig({ SQL_SSL: 'true' }), { rejectUnauthorized: true });
  assert.equal(getSqlSslConfig({ SQL_SSL: 'false' }), undefined);
});

test('SQL SSL accepts a PEM CA with escaped newlines', () => {
  assert.deepEqual(getSqlSslConfig({ SQL_SSL: 'true', SQL_SSL_CA: '-----BEGIN CERTIFICATE-----\\nabc\\n-----END CERTIFICATE-----' }), {
    rejectUnauthorized: true,
    ca: '-----BEGIN CERTIFICATE-----\nabc\n-----END CERTIFICATE-----',
  });
});

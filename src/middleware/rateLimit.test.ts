Failed to create stream fd: Operation not permitted
Failed to create stream fd: Operation not permitted
Failed to create stream fd: Operation not permitted
import test from 'node:test';
import assert from 'node:assert/strict';
import { getRateLimitClientIp } from './rateLimit';

test('rate limit client IP uses Express trusted proxy resolution', () => {
  assert.equal(
    getRateLimitClientIp({ ip: '203.0.113.5', socket: { remoteAddress: '10.0.0.2' } } as never),
    '203.0.113.5',
  );
  assert.equal(
    getRateLimitClientIp({ ip: '', socket: { remoteAddress: '127.0.0.1' } } as never),
    '127.0.0.1',
  );
});

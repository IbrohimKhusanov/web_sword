import test from 'node:test';
import assert from 'node:assert/strict';
import type { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { apiErrorHandler, createSecurityHeadersMiddleware } from './app';

function runErrorHandler(error: unknown) {
  let status = 0;
  let body: unknown;
  const response = {
    headersSent: false,
    status(code: number) {
      status = code;
      return this;
    },
    json(value: unknown) {
      body = value;
      return this;
    },
  } as unknown as Response;
  apiErrorHandler(error, {} as Request, response, (() => {}) as NextFunction);
  return { status, body };
}

test('malformed API JSON returns a safe JSON 400 response', () => {
  const error = Object.assign(new SyntaxError('unexpected body details'), { status: 400 });
  assert.deepEqual(runErrorHandler(error), { status: 400, body: { error: 'Malformed JSON request.' } });
});

test('upload size limit returns JSON 413 and hides internal Multer details', () => {
  const error = new multer.MulterError('LIMIT_FILE_SIZE');
  assert.deepEqual(runErrorHandler(error), { status: 413, body: { error: 'Uploaded file is too large.' } });
});

test('production security headers deny framing and enable HSTS only over TLS', () => {
  const headers = new Map<string, string>();
  const middleware = createSecurityHeadersMiddleware(true);
  middleware(
    { secure: true } as Request,
    { setHeader(name: string, value: string) { headers.set(name, value); } } as unknown as Response,
    (() => {}) as NextFunction,
  );
  assert.equal(headers.get('X-Frame-Options'), 'DENY');
  assert.match(headers.get('Content-Security-Policy') ?? '', /frame-ancestors 'none'/);
  assert.equal(headers.get('Strict-Transport-Security'), 'max-age=31536000; includeSubDomains');
});

test('security headers omit HSTS for an insecure request', () => {
  const headers = new Map<string, string>();
  createSecurityHeadersMiddleware(true)(
    { secure: false } as Request,
    { setHeader(name: string, value: string) { headers.set(name, value); } } as unknown as Response,
    (() => {}) as NextFunction,
  );
  assert.equal(headers.has('Strict-Transport-Security'), false);
});

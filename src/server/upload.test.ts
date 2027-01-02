import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { saveValidatedUploadedImage, UPLOADS_DIR } from './upload';

test('Vercel uploads fail closed when persistent Blob storage is not configured', async () => {
  const previousVercel = process.env.VERCEL;
  const previousToken = process.env.BLOB_READ_WRITE_TOKEN;
  process.env.VERCEL = '1';
  delete process.env.BLOB_READ_WRITE_TOKEN;

  let unexpectedUploadUrl: string | undefined;
  try {
    await assert.rejects(
      saveValidatedUploadedImage(
        Buffer.from(
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/GngAAAAASUVORK5CYII=',
          'base64'
        )
      ).then((result) => {
        unexpectedUploadUrl = result.url;
        return result;
      }),
      /BLOB_READ_WRITE_TOKEN/
    );
  } finally {
    if (previousVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = previousVercel;
    if (previousToken === undefined) delete process.env.BLOB_READ_WRITE_TOKEN;
    else process.env.BLOB_READ_WRITE_TOKEN = previousToken;

    if (unexpectedUploadUrl?.startsWith('/uploads/')) {
      await fs.rm(path.join(UPLOADS_DIR, path.basename(unexpectedUploadUrl)), { force: true });
    }
  }
});

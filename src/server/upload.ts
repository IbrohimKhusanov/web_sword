import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import { fileTypeFromBuffer } from 'file-type';

export const UPLOADS_DIR = process.env.VERCEL
  ? path.resolve('/tmp', 'sword-uploads')
  : path.resolve(process.cwd(), 'uploads');

const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
    files: 1,
  },
});

/**
 * Validates uploaded image bytes using file-type magic bytes (never trusts file extension or MIME header).
 */
export async function saveValidatedUploadedImage(buffer: Buffer): Promise<{
  url: string;
  mime: string;
  sizeBytes: number;
}> {
  const detected = await fileTypeFromBuffer(buffer);
  if (!detected || !ALLOWED_MIME_EXT[detected.mime]) {
    throw new Error('Invalid file content. Only real JPEG, PNG, and WebP images are permitted.');
  }

  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  const ext = ALLOWED_MIME_EXT[detected.mime];
  const fileName = `sword_${Date.now()}_${crypto.randomBytes(6).toString('hex')}.${ext}`;
  const fullPath = path.join(UPLOADS_DIR, fileName);

  await fs.writeFile(fullPath, buffer);
  return {
    url: `/uploads/${fileName}`,
    mime: detected.mime,
    sizeBytes: buffer.length,
  };
}

import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  adminUser?: {
    id: number;
    uid: string;
    email: string;
    name: string;
    role: string;
  };
}

const DEFAULT_OWNER_EMAIL = 'xusanovibrohim133@gmail.com';

function getConfiguredAdminEmails(): Set<string> {
  const raw = process.env.ADMIN_EMAILS ?? '';
  const list = raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  list.push(DEFAULT_OWNER_EMAIL.toLowerCase());
  return new Set(list);
}

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing token' });
    return;
  }

  const token = authHeader.split('Bearer ')[1];
  let decoded: DecodedIdToken;
  try {
    decoded = await adminAuth.verifyIdToken(token);
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid token' });
    return;
  }

  const email = (decoded.email ?? '').trim().toLowerCase();
  if (!email) {
    res.status(403).json({ error: 'Forbidden: Email is required for admin access' });
    return;
  }

  try {
    const allowedEmails = getConfiguredAdminEmails();
    const existingRows = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const existing = existingRows[0];

    const isEnvAllowed = allowedEmails.has(email);
    const shouldBeAdmin = isEnvAllowed || (existing?.role === 'ADMIN' && existing?.isActive);

    const syncedRows = await db
      .insert(users)
      .values({
        uid: decoded.uid,
        email,
        name: decoded.name ?? '',
        role: isEnvAllowed ? 'ADMIN' : 'VIEWER',
        isActive: true,
      })
      .onConflictDoUpdate({
        target: users.email,
        set: {
          uid: decoded.uid,
          name: decoded.name ?? existing?.name ?? '',
          role: isEnvAllowed ? 'ADMIN' : (existing?.role ?? 'VIEWER'),
          updatedAt: new Date(),
        },
      })
      .returning();

    const dbUser = syncedRows[0];
    if (!dbUser || !dbUser.isActive || (!shouldBeAdmin && dbUser.role !== 'ADMIN')) {
      res.status(403).json({
        error: 'Forbidden: This account is not authorized as an administrator.',
      });
      return;
    }

    req.user = decoded;
    req.adminUser = {
      id: dbUser.id,
      uid: dbUser.uid,
      email: dbUser.email,
      name: dbUser.name,
      role: dbUser.role,
    };
    next();
  } catch (error) {
    console.error('Admin authorization check failed:', error);
    res.status(500).json({ error: 'Database error during admin authorization.' });
  }
};

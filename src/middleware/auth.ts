import type { Request, Response, NextFunction } from 'express';
import {
  ADMIN_SESSION_COOKIE,
  getSessionVerifyConfig,
  isTrustedCsrfRequest,
  parseCookies,
  verifyAdminSession,
  withTimeout,
} from '../server/adminSession.ts';

export interface AuthRequest extends Request {
  adminUser?: {
    email: string;
    role: 'ADMIN';
  };
}

export function setAdminNoStoreHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
  next();
}

export function verifyAdminCsrf(req: Request, res: Response, next: NextFunction): void {
  if (!isTrustedCsrfRequest(req)) {
    res.status(403).json({ error: 'Forbidden: Invalid request origin.' });
    return;
  }
  next();
}

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[ADMIN_SESSION_COOKIE];

  if (!token) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const configResult = getSessionVerifyConfig();
  if (!configResult.ok) {
    console.error(`[auth] Missing or invalid environment variable: ${configResult.missingOrInvalidVar}`);
    res.status(503).json({ error: 'Admin authentication is not configured.' });
    return;
  }

  try {
    const claims = await withTimeout(
      verifyAdminSession(token, {
        adminEmail: configResult.adminEmail,
        sessionSecret: configResult.sessionSecret,
        sessionVersion: configResult.sessionVersion,
      }),
      5_000,
      'session-verify'
    );

    if (!claims) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    req.adminUser = {
      email: claims.email,
      role: claims.role,
    };
    next();
  } catch (error) {
    console.error('[auth] Session verification failed:', error instanceof Error ? error.message : 'Unknown');
    res.status(401).json({ error: 'Unauthorized' });
  }
};

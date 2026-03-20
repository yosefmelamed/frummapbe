import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { randomBytes, randomUUID } from 'crypto';
import { prisma } from '../lib/prisma';
import { signAccess, signRefresh, verifyRefresh, hashToken, newFamily, REFRESH_TTL_SECONDS } from '../lib/jwt';
import { sendVerificationEmail, sendPasswordResetEmail } from '../lib/email';
import { validate } from '../middleware/validate';
import { authLimiter } from '../middleware/rateLimit';
import {
  RegisterSchema, LoginSchema,
  ForgotPasswordSchema, ResetPasswordSchema,
} from '../lib/validation';

const router = Router();

const REFRESH_COOKIE_OPTS = {
  httpOnly: true,
  secure:   process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge:   REFRESH_TTL_SECONDS * 1000,
  path:     '/api/auth/refresh',
};

// ── POST /api/auth/register ───────────────────────────────────
router.post('/register', authLimiter, validate(RegisterSchema), async (req: Request, res: Response) => {
  const { firstName, lastName, email, password } = req.body;
  try {
    const existing = await prisma.user.findUnique({ where: { email } });
    // Always return same message to prevent email enumeration
    const msg = { message: 'If that email is available, a verification link has been sent.' };
    if (existing) return res.json(msg);

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({ data: { firstName, lastName, email, passwordHash } });

    const token = randomBytes(32).toString('hex');
    await prisma.emailVerifyToken.create({
      data: { userId: user.id, token, expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) },
    });
    await sendVerificationEmail(email, firstName, token);

    return res.json(msg);
  } catch (err) {
    console.error('[register]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ── POST /api/auth/verify-email ───────────────────────────────
router.post('/verify-email', async (req: Request, res: Response) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ error: 'Token required' });
  try {
    const record = await prisma.emailVerifyToken.findUnique({ where: { token } });
    if (!record || record.usedAt || record.expiresAt < new Date()) {
      return res.status(400).json({ error: 'Verification link is invalid or expired' });
    }
    await prisma.$transaction([
      prisma.user.update({ where: { id: record.userId }, data: { emailVerified: true } }),
      prisma.emailVerifyToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    ]);
    return res.json({ message: 'Email verified. You can now log in.' });
  } catch (err) {
    console.error('[verify-email]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ── POST /api/auth/resend-verification ───────────────────────
router.post('/resend-verification', authLimiter, async (req: Request, res: Response) => {
  const { email } = req.body;
  const msg = { message: 'If that account exists and is unverified, a new link has been sent.' };
  if (!email) return res.json(msg);
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.emailVerified) return res.json(msg);
    const token = randomBytes(32).toString('hex');
    await prisma.emailVerifyToken.create({
      data: { userId: user.id, token, expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) },
    });
    await sendVerificationEmail(email, user.firstName, token);
    return res.json(msg);
  } catch (err) {
    console.error('[resend-verification]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ── POST /api/auth/login ──────────────────────────────────────
router.post('/login', authLimiter, validate(LoginSchema), async (req: Request, res: Response) => {
  const { email, password } = req.body;
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    // Always bcrypt.compare to prevent timing attacks
    const dummy = '$2a$12$aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
    const match = await bcrypt.compare(password, user?.passwordHash ?? dummy);

    if (!user || !match) return res.status(401).json({ error: 'Invalid credentials' });
    if (!user.active) return res.status(403).json({ error: 'Account is deactivated' });
    if (!user.emailVerified) return res.status(403).json({ error: 'Please verify your email before logging in' });

    const accessToken  = signAccess({ sub: user.id, email: user.email, role: user.role });
    const refreshToken = randomUUID();
    const family       = newFamily();

    await prisma.refreshToken.create({
      data: {
        userId:    user.id,
        token:     hashToken(refreshToken),
        family,
        expiresAt: new Date(Date.now() + REFRESH_TTL_SECONDS * 1000),
      },
    });

    res.cookie('refresh_token', refreshToken, REFRESH_COOKIE_OPTS);
    return res.json({
      accessToken,
      user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role },
    });
  } catch (err) {
    console.error('[login]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ── POST /api/auth/refresh ────────────────────────────────────
router.post('/refresh', async (req: Request, res: Response) => {
  const rawToken = req.cookies?.refresh_token;
  if (!rawToken) return res.status(401).json({ error: 'No refresh token' });
  try {
    verifyRefresh(rawToken); // check JWT signature + expiry
  } catch {
    return res.status(401).json({ error: 'Invalid refresh token' });
  }
  try {
    const hashed = hashToken(rawToken);
    const stored = await prisma.refreshToken.findUnique({ where: { token: hashed }, include: { user: true } });

    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      // Possible token reuse — revoke entire family
      if (stored) {
        await prisma.refreshToken.updateMany({ where: { family: stored.family }, data: { revokedAt: new Date() } });
      }
      res.clearCookie('refresh_token');
      return res.status(401).json({ error: 'Refresh token invalid or reused' });
    }

    const { user } = stored;
    if (!user.active) return res.status(403).json({ error: 'Account deactivated' });

    // Rotate token
    await prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
    const newRefresh = randomUUID();
    await prisma.refreshToken.create({
      data: {
        userId:    user.id,
        token:     hashToken(newRefresh),
        family:    stored.family,
        expiresAt: new Date(Date.now() + REFRESH_TTL_SECONDS * 1000),
      },
    });

    const accessToken = signAccess({ sub: user.id, email: user.email, role: user.role });
    res.cookie('refresh_token', newRefresh, REFRESH_COOKIE_OPTS);
    return res.json({
      accessToken,
      user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role },
    });
  } catch (err) {
    console.error('[refresh]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ── POST /api/auth/logout ─────────────────────────────────────
router.post('/logout', async (req: Request, res: Response) => {
  const rawToken = req.cookies?.refresh_token;
  if (rawToken) {
    await prisma.refreshToken.updateMany({ where: { token: hashToken(rawToken) }, data: { revokedAt: new Date() } }).catch(() => {});
  }
  res.clearCookie('refresh_token', { path: '/api/auth/refresh' });
  return res.json({ message: 'Logged out' });
});

// ── POST /api/auth/forgot-password ───────────────────────────
router.post('/forgot-password', authLimiter, validate(ForgotPasswordSchema), async (req: Request, res: Response) => {
  const { email } = req.body;
  const msg = { message: 'If an account exists with that email, a reset link has been sent.' };
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.active) return res.json(msg);

    // Invalidate existing tokens
    await prisma.passwordResetToken.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } });

    const token = randomBytes(32).toString('hex');
    await prisma.passwordResetToken.create({
      data: { userId: user.id, token, expiresAt: new Date(Date.now() + 60 * 60 * 1000) },
    });
    await sendPasswordResetEmail(email, user.firstName, token);
    return res.json(msg);
  } catch (err) {
    console.error('[forgot-password]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ── POST /api/auth/reset-password ────────────────────────────
router.post('/reset-password', authLimiter, validate(ResetPasswordSchema), async (req: Request, res: Response) => {
  const { token, password } = req.body;
  try {
    const record = await prisma.passwordResetToken.findUnique({ where: { token } });
    if (!record || record.usedAt || record.expiresAt < new Date()) {
      return res.status(400).json({ error: 'Reset link is invalid or expired' });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.$transaction([
      prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
      prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
      prisma.refreshToken.updateMany({ where: { userId: record.userId }, data: { revokedAt: new Date() } }),
    ]);
    return res.json({ message: 'Password reset successfully. Please log in.' });
  } catch (err) {
    console.error('[reset-password]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ── GET /api/auth/me ──────────────────────────────────────────
router.get('/me', async (req: Request, res: Response) => {
  const token = req.headers.authorization?.slice(7);
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const { verifyAccess } = await import('../lib/jwt');
    const payload = verifyAccess(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, firstName: true, lastName: true, role: true, emailVerified: true, createdAt: true },
    });
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json(user);
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
});

export default router;

import jwt from 'jsonwebtoken';
import { createHash, randomUUID } from 'crypto';

const ACCESS_SECRET  = process.env.JWT_ACCESS_SECRET!;
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET!;

export const ACCESS_TTL_SECONDS  = 15 * 60;           // 15 min
export const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;  // 7 days

export interface AccessPayload  { sub: string; email: string; role: 'USER' | 'ADMIN'; iat?: number; exp?: number; }
export interface RefreshPayload { sub: string; family: string; iat?: number; exp?: number; }

export const signAccess  = (p: Omit<AccessPayload,  'iat'|'exp'>) => jwt.sign(p, ACCESS_SECRET,  { expiresIn: ACCESS_TTL_SECONDS });
export const signRefresh = (p: Omit<RefreshPayload, 'iat'|'exp'>) => jwt.sign(p, REFRESH_SECRET, { expiresIn: REFRESH_TTL_SECONDS });
export const verifyAccess  = (t: string) => jwt.verify(t, ACCESS_SECRET)  as AccessPayload;
export const verifyRefresh = (t: string) => jwt.verify(t, REFRESH_SECRET) as RefreshPayload;
export const hashToken = (t: string)  => createHash('sha256').update(t).digest('hex');
export const newFamily = () => randomUUID();

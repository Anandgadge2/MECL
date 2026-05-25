// MECL LIMS — JWT Authentication Utility
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'mecl_lims_jwt_super_secret_key_2026_enterprise_production';
const JWT_ACCESS_EXPIRATION = process.env.JWT_ACCESS_EXPIRATION || '15m';
const JWT_REFRESH_EXPIRATION = process.env.JWT_REFRESH_EXPIRATION || '7d';

export interface TokenPayload {
  userId: string;
  username: string;
  email: string;
  roles: string[];
  permissions: string[];
}

/**
 * Signs a new secure Access Token containing user metadata, roles, and permissions.
 */
export function signAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_ACCESS_EXPIRATION as any });
}

/**
 * Signs a lightweight Refresh Token with user identification.
 */
export function signRefreshToken(userId: string): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: JWT_REFRESH_EXPIRATION as any });
}

/**
 * Verifies a token signature and returns its payload if valid, otherwise returns null.
 */
export function verifyToken<T = any>(token: string): T | null {
  try {
    return jwt.verify(token, JWT_SECRET) as T;
  } catch (error) {
    return null;
  }
}

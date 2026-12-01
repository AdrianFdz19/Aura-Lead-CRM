import prisma from '@/lib/prisma';
import crypto from 'crypto';
import { NextResponse } from 'next/server';

const REFRESH_COOKIE_NAME = 'refresh_session';
const REFRESH_TOKEN_TTL_DAYS = 14; // e.g., 14 days

interface RefreshUserPayload {
  id: string;
  tenantId: string;
}

export function hashRefreshToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export async function setRefreshTokenCookie(
  res: NextResponse,
  user: RefreshUserPayload
): Promise<NextResponse> {
  // 1. Generate a cryptographically strong opaque token (raw for cookie, hashed for DB)
  const rawToken = crypto.randomBytes(48).toString('base64url');
  const tokenHash = hashRefreshToken(rawToken);

  const expiresAt = new Date(
    Date.now() + REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000
  );

  // 2. Persist hashed token scoped to userId + tenantId
  await prisma.refreshToken.create({
    data: {
      tokenHash,
      userId: user.id,
      tenantId: user.tenantId,
      expiresAt,
    },
  });

  // 3. Attach HttpOnly, SameSite=Lax, Secure cookie to the response
  res.cookies.set(REFRESH_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  });

  return res;
};
import { SignJWT } from 'jose';
import { NextResponse } from 'next/server';

const SESSION_COOKIE_NAME = 'session';
const SESSION_TTL_SECONDS = 60 * 60; // 1 hour (use 60 * 15 for 15 minutes)

export interface SessionPayloadInput {
  userId: string;
  tenantId: string;
  role: string;
  subscriptionStatus?: string | null;
}

export async function setSessionTokenCookie(
  res: NextResponse,
  payload: SessionPayloadInput
): Promise<NextResponse> {
  const secretValue = process.env.JWT_SECRET;
  if (!secretValue) {
    throw new Error('JWT_SECRET is not configured');
  }

  const secret = new TextEncoder().encode(secretValue);
  const nowSeconds = Math.floor(Date.now() / 1000);
  const expiresAt = new Date((nowSeconds + SESSION_TTL_SECONDS) * 1000);

  const token = await new SignJWT({
    userId: payload.userId,
    tenantId: payload.tenantId,
    role: payload.role,
    status: payload.subscriptionStatus || 'pending_payment',
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt(nowSeconds)
    .setExpirationTime(nowSeconds + SESSION_TTL_SECONDS)
    .sign(secret);

  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  });

  return res;
}
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { hashRefreshToken, setRefreshTokenCookie } from '@/utils/auth/refresh-token';
import { setSessionTokenCookie } from '@/utils/auth/session-token';

const REFRESH_COOKIE_NAME = 'refresh_session';
const SESSION_COOKIE_NAME = 'session';

function clearAuthCookies(res: NextResponse) {
  const cookieOptions = {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  };

  res.cookies.set(SESSION_COOKIE_NAME, '', cookieOptions);
  res.cookies.set(REFRESH_COOKIE_NAME, '', cookieOptions);
}

export async function POST(req: NextRequest) {
  try {
    const rawRefreshToken = req.cookies.get(REFRESH_COOKIE_NAME)?.value;

    if (!rawRefreshToken) {
      const res = NextResponse.json({ error: 'Missing refresh token' }, { status: 401 });
      clearAuthCookies(res);
      return res;
    }

    const tokenHash = hashRefreshToken(rawRefreshToken);
    const now = new Date();

    const storedToken = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          include: {
            tenant: {
              include: {
                subscription: true,
              },
            },
          },
        },
      },
    });

    if (!storedToken) {
      const res = NextResponse.json({ error: 'Invalid refresh token' }, { status: 401 });
      clearAuthCookies(res);
      return res;
    }

    // Reuse detection: if an already-revoked token is presented, revoke all active tokens for this user & tenant
    if (storedToken.revokedAt) {
      await prisma.refreshToken.updateMany({
        where: {
          userId: storedToken.userId,
          tenantId: storedToken.tenantId,
          revokedAt: null,
        },
        data: { revokedAt: now },
      });

      const res = NextResponse.json(
        { error: 'Refresh token reuse detected. Session revoked.' },
        { status: 401 }
      );
      clearAuthCookies(res);
      return res;
    }

    const { user } = storedToken;
    const tenant = user.tenant;

    if (
      storedToken.expiresAt <= now ||
      storedToken.tenantId !== user.tenantId ||
      !user.isActive ||
      !tenant?.isActive
    ) {
      await prisma.refreshToken.update({
        where: { id: storedToken.id },
        data: { revokedAt: now },
      });

      const res = NextResponse.json({ error: 'Session expired or inactive' }, { status: 401 });
      clearAuthCookies(res);
      return res;
    }

    // Revoke the consumed refresh token so it can never be reused
    await prisma.refreshToken.update({
      where: {
        id: storedToken.id,
        tenantId: storedToken.tenantId,
      },
      data: { revokedAt: now },
    });

    const res = NextResponse.json({ message: 'Token refreshed' }, { status: 200 });

    // Mint a fresh short-lived session JWT + rotate refresh_session cookie
    await setSessionTokenCookie(res, {
      userId: user.id,
      tenantId: user.tenantId,
      role: user.role,
      subscriptionStatus: tenant.subscription?.status,
    });

    await setRefreshTokenCookie(res, {
      id: user.id,
      tenantId: user.tenantId,
    });

    return res;
  } catch (error) {
    console.error('[REFRESH_TOKEN_ERROR]', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
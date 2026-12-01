import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { hashRefreshToken } from '@/utils/auth/refresh-token';

const SESSION_COOKIE_NAME = 'session';
const REFRESH_COOKIE_NAME = 'refresh_session';

export async function POST() {
  try {
    const cookieStore = await cookies();
    const rawRefreshToken = cookieStore.get(REFRESH_COOKIE_NAME)?.value;

    if (rawRefreshToken) {
      const tokenHash = hashRefreshToken(rawRefreshToken);

      await prisma.refreshToken.updateMany({
        where: {
          tokenHash,
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      });
    }

    const res = NextResponse.json({ message: 'Logout exitoso' }, { status: 200 });

    const clearOptions = {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 0,
    };

    res.cookies.set(SESSION_COOKIE_NAME, '', clearOptions);
    res.cookies.set(REFRESH_COOKIE_NAME, '', clearOptions);

    return res;
  } catch (err) {
    console.error('Error en logout:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
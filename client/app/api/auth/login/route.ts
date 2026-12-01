import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { compare } from 'bcryptjs';
import { z } from 'zod';
import { setSessionTokenCookie } from '@/utils/auth/session-token';
import { setRefreshTokenCookie } from '@/utils/auth/refresh-token';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, password } = loginSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email },
      include: { tenant: { include: { subscription: true } } },
    });

    if (!user || !(await compare(password, user.passwordHash))) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    if (!user.isActive || !user.tenant?.isActive) {
      return NextResponse.json({ error: 'Account or tenant is inactive' }, { status: 403 });
    }

    const res = NextResponse.json({ message: 'Login successful' }, { status: 200 });

    await setSessionTokenCookie(res, {
      userId: user.id,
      tenantId: user.tenantId,
      role: user.role,
      subscriptionStatus: user.tenant.subscription?.status,
    });

    await setRefreshTokenCookie(res, {
      id: user.id,
      tenantId: user.tenantId,
    });

    return res;
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', issues: error.flatten() },
        { status: 400 }
      );
    }

    console.error('[LOGIN_ERROR]', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
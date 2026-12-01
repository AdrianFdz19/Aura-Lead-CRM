import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const SESSION_COOKIE = 'session';
const REFRESH_COOKIE = 'refresh_session';

function isProtectedRoute(pathname: string) {
  return (
    pathname === '/' ||
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/checkout')
  );
}

function redirectToLogin(request: NextRequest, clearCookies = false) {
  const response = NextResponse.redirect(new URL('/auth/login', request.url));

  if (clearCookies) {
    const clearOpts = {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 0,
    };
    response.cookies.set(SESSION_COOKIE, '', clearOpts);
    response.cookies.set(REFRESH_COOKIE, '', clearOpts);
  }

  return response;
}

export async function proxy(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const hasRefreshCookie = Boolean(request.cookies.get(REFRESH_COOKIE)?.value);
  const { pathname } = request.nextUrl;

  // 1. No access session cookie present
  if (!token) {
    if (isProtectedRoute(pathname)) {
      // If a refresh_session cookie exists, let /auth/refresh trigger POST /api/auth/refresh
      if (hasRefreshCookie && pathname !== '/auth/login') {
        const refreshUrl = new URL('/auth/refresh', request.url);
        refreshUrl.searchParams.set('next', pathname);
        return NextResponse.redirect(refreshUrl);
      }

      return redirectToLogin(request, false);
    }

    return NextResponse.next();
  }

  // 2. Session cookie present: verify signature & expiration
  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    await jwtVerify(token, secret);

    if (pathname === '/' || pathname === '/auth/login' || pathname === '/auth/register') {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }

    return NextResponse.next();
  } catch {
    // Session JWT expired or invalid: try silent refresh if refresh_session exists
    if (hasRefreshCookie && isProtectedRoute(pathname)) {
      const refreshUrl = new URL('/auth/refresh', request.url);
      refreshUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(refreshUrl);
    }

    return redirectToLogin(request, true);
  }
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|api/auth/.*|api/webhooks/.*).*)',
  ],
};
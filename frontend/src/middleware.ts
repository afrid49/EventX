import { NextRequest, NextResponse } from 'next/server';

const PROTECTED_ROUTES = [
  '/dashboard',
  '/organizer',
  '/admin',
  '/organizations',
  '/registrations',
  '/certificates',
  '/feedback',
];

function isTokenExpired(token: string): boolean {
  try {
    const parts = token.split('.');

    if (parts.length !== 3) {
      return true;
    }

    const payload = JSON.parse(
      Buffer.from(
        parts[1]
          .replace(/-/g, '+')
          .replace(/_/g, '/'),
        'base64',
      ).toString('utf-8'),
    );

    if (typeof payload.exp !== 'number') {
      return true;
    }

    return payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtectedRoute = PROTECTED_ROUTES.some(
    (route) =>
      pathname === route ||
      pathname.startsWith(`${route}/`),
  );

  if (!isProtectedRoute) {
    return NextResponse.next();
  }

  const token =
    request.cookies.get('eventx_token')?.value;

  /*
   * No authentication cookie
   */
  if (!token) {
    const loginUrl = new URL(
      '/login',
      request.url,
    );

    loginUrl.searchParams.set(
      'redirect',
      pathname,
    );

    return NextResponse.redirect(loginUrl);
  }

  /*
   * Expired or malformed token
   */
  if (isTokenExpired(token)) {
    const loginUrl = new URL(
      '/login',
      request.url,
    );

    loginUrl.searchParams.set(
      'redirect',
      pathname,
    );

    const response =
      NextResponse.redirect(loginUrl);

    response.cookies.delete(
      'eventx_token',
    );

    return response;
  }

  /*
   * Token exists and is not expired.
   *
   * Actual authorization is handled by
   * the backend using:
   *
   * - UserRole
   * - OrganizationRole
   * - event permissions
   */
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/organizer/:path*',
    '/admin/:path*',
    '/organizations/:path*',
    '/registrations/:path*',
    '/certificates/:path*',
    '/feedback/:path*',
  ],
};
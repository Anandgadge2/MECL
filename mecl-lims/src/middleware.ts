// MECL LIMS — Global Security & Route Authorization Middleware
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Route-to-Permission mapping for dashboard modules
const MODULE_PERMISSIONS: { [key: string]: string } = {
  '/dashboard/users': 'USER.READ',
  '/dashboard/roles': 'ROLE.ASSIGN',
  '/dashboard/master': 'MASTER.READ',
  '/dashboard/sample-reg': 'SAMPLE.READ',
  '/dashboard/job-allotment': 'JOB.READ',
  '/dashboard/worksheets': 'RESULT.CREATE',
  '/dashboard/reviews': 'REVIEW.EXECUTE',
  '/dashboard/approvals': 'APPROVAL.EXECUTE',
  '/dashboard/test-reports': 'REPORT.DOWNLOAD',
  '/dashboard/inventory': 'INVENTORY.MANAGE',
  '/dashboard/equipment': 'EQUIPMENT.MANAGE',
  '/dashboard/quality-control': 'QC.MANAGE',
  '/dashboard/sap': 'SETTINGS.MANAGE',
  '/dashboard/support': 'SUPPORT.MANAGE',
  '/dashboard/change-requests': 'CHANGE.MANAGE',
  '/dashboard/documents': 'DOCUMENT.MANAGE',
  '/dashboard/audit-logs': 'AUDIT.VIEW',
  '/dashboard/settings': 'SETTINGS.MANAGE',
};

/**
 * Decodes the JWT payload safely in the Edge Runtime.
 */
function decodeJwt(token: string): any {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (error) {
    return null;
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. PUBLIC ROUTES PASS-THROUGH
  if (
    pathname === '/' ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/forgot-password') ||
    pathname.startsWith('/reset-password') ||
    pathname.startsWith('/api/auth/login') ||
    pathname.startsWith('/api/auth/forgot-password') ||
    pathname.startsWith('/api/auth/reset-password')
  ) {
    return NextResponse.next();
  }

  // 2. TOKEN EXTRACTION
  const tokenCookie = request.cookies.get('accessToken');
  let token = tokenCookie?.value;

  // Fallback to Authorization Header (for mobile or API clients)
  if (!token) {
    const authHeader = request.headers.get('Authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    }
  }

  // 3. SECURE REDIRECT TO LOGIN IF NO TOKEN
  if (!token) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized: Missing session token', errors: [{ message: 'Session token is required.' }] },
        { status: 401 }
      );
    }
    const loginUrl = new URL('/login', request.url);
    // Remember targeted redirect location
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 4. DECODE PAYLOAD AND VERIFY ROLE ACCESS
  const payload = decodeJwt(token);
  if (!payload) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized: Invalid session token', errors: [{ message: 'Session token is invalid or expired.' }] },
        { status: 401 }
      );
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Check expiration (exp is in seconds)
  const isExpired = payload.exp && Date.now() >= payload.exp * 1000;
  if (isExpired) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized: Session expired', errors: [{ message: 'Session has expired.' }] },
        { status: 401 }
      );
    }
    return NextResponse.redirect(new URL('/login?reason=expired', request.url));
  }

  // 5. PERMISSION MODULE CHECK (RBAC Gate)
  const isSuperAdmin = payload.roles && payload.roles.includes('SUPER_ADMIN');
  if (!isSuperAdmin) {
    // Find matching dashboard permission mapping
    for (const route in MODULE_PERMISSIONS) {
      if (pathname.startsWith(route)) {
        const requiredPermission = MODULE_PERMISSIONS[route];
        const userPermissions = payload.permissions || [];
        
        if (!userPermissions.includes(requiredPermission)) {
          if (pathname.startsWith('/api/')) {
            return NextResponse.json(
              { success: false, message: 'Forbidden: Insufficient privileges', errors: [{ message: `Requires ${requiredPermission} permission.` }] },
              { status: 403 }
            );
          }
          return NextResponse.redirect(new URL('/unauthorized', request.url));
        }
        break; // Match found and passed
      }
    }
  }

  // Set downstream custom user headers so Route Handlers don't need to decode token again
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-user-id', payload.userId);
  requestHeaders.set('x-user-username', payload.username);
  requestHeaders.set('x-user-email', payload.email);
  requestHeaders.set('x-user-roles', JSON.stringify(payload.roles || []));
  requestHeaders.set('x-user-permissions', JSON.stringify(payload.permissions || []));

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

// Ensure middleware is only evaluated on actual dashboard routes and internal API handlers
export const config = {
  matcher: [
    '/dashboard/:path*', 
    '/api/:path*',
    // Exclude static assets
    '/((?!_next/static|_next/image|favicon.ico|logos/|templates/).*)'
  ],
};

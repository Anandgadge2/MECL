// MECL LIMS — Authentication Logout API Endpoint (Next.js Route Handler)
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/utils/apiResponse';
import { headers } from 'next/headers';

export async function POST(request: NextRequest) {
  try {
    const headersList = await headers();
    const userId = headersList.get('x-user-id');
    const username = headersList.get('x-user-username') || 'Unknown';
    const roles = headersList.get('x-user-roles') || '[]';
    const userRole = (JSON.parse(roles))[0] || 'GUEST';
    
    const ipAddress = headersList.get('x-forwarded-for') || '127.0.0.1';
    const userAgent = headersList.get('user-agent') || 'Unknown';

    if (userId) {
      // 1. CLEAR REFRESH TOKEN IN DATABASE
      await prisma.user.update({
        where: { id: userId },
        data: {
          refreshToken: null,
          refreshTokenExpiry: null,
        },
      });

      // 2. CREATE LOGOUT AUDIT TRAIL
      await prisma.auditLog.create({
        data: {
          userId,
          userName: username,
          userRole,
          action: 'LOGOUT',
          module: 'AUTH',
          entityName: 'User',
          recordId: userId,
          ipAddress,
          userAgent,
        },
      });
    }

    // 3. COMPOSE SUCCESS PACKAGE AND EXTINGUISH COOKIES
    const response = apiSuccess(null, 'User logged out successfully');

    response.cookies.set('accessToken', '', {
      httpOnly: true,
      path: '/',
      maxAge: 0, // Invalidate immediately
    });

    response.cookies.set('refreshToken', '', {
      httpOnly: true,
      path: '/',
      maxAge: 0, // Invalidate immediately
    });

    return response;
  } catch (error: any) {
    console.error('Logout error:', error);
    return apiError('Server Error during logout', [{ message: error.message }]);
  }
}

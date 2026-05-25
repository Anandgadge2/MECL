// MECL LIMS — Authentication Password Changing API Endpoint (Next.js Route Handler)
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/utils/apiResponse';
import bcrypt from 'bcryptjs';
import { headers } from 'next/headers';

export async function PUT(request: NextRequest) {
  try {
    const headersList = await headers();
    const userId = headersList.get('x-user-id');
    const username = headersList.get('x-user-username') || 'Unknown';
    const roles = headersList.get('x-user-roles') || '[]';
    const userRole = (JSON.parse(roles))[0] || 'GUEST';

    if (!userId) {
      return apiError('Unauthorized', [{ message: 'Missing user identification header.' }], 401);
    }

    const { oldPassword, newPassword } = await request.json();

    // 1. INPUT VALIDATION
    if (!oldPassword || !newPassword) {
      return apiError('Validation failed', [
        { field: 'oldPassword', message: 'Current password is required.' },
        { field: 'newPassword', message: 'New password is required.' }
      ]);
    }

    if (newPassword.length < 8) {
      return apiError('Validation failed', [
        { field: 'newPassword', message: 'New password must be at least 8 characters long.' }
      ]);
    }

    // 2. FETCH CURRENT PASSWORD HASH
    const user = await prisma.user.findUnique({
      where: { id: userId, isDeleted: false }
    });

    if (!user) {
      return apiError('User not found', [{ message: 'User record does not exist.' }], 404);
    }

    // 3. COMPARE CURRENT PASSWORD
    const isOldPasswordValid = await bcrypt.compare(oldPassword, user.passwordHash);
    if (!isOldPasswordValid) {
      return apiError('Current password incorrect', [{ field: 'oldPassword', message: 'The current password entered is incorrect.' }], 400);
    }

    // Prevents reuse of same password
    const isSamePassword = await bcrypt.compare(newPassword, user.passwordHash);
    if (isSamePassword) {
      return apiError('Validation failed', [{ field: 'newPassword', message: 'New password cannot be the same as your current password.' }], 400);
    }

    // 4. HASH NEW PASSWORD & RESET REFRESH TOKEN
    const salt = await bcrypt.genSalt(10);
    const newPasswordHash = await bcrypt.hash(newPassword, salt);

    await prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash: newPasswordHash,
        passwordChangedAt: new Date(),
        refreshToken: null,          // Revoke other session tokens
        refreshTokenExpiry: null
      }
    });

    // 5. WRITE AUDIT TRAIL ENTRY
    await prisma.auditLog.create({
      data: {
        userId,
        userName: username,
        userRole,
        action: 'PASSWORD_CHANGED',
        module: 'AUTH',
        entityName: 'User',
        recordId: userId,
        ipAddress: headersList.get('x-forwarded-for') || '127.0.0.1',
        userAgent: headersList.get('user-agent') || 'Unknown',
      }
    });

    // 6. COMPOSE RESPONSE & EXTINGUISH COOKIES (Force re-login for security)
    const response = apiSuccess(null, 'Password changed successfully. Please log in again with your new credentials.');

    response.cookies.set('accessToken', '', {
      httpOnly: true,
      path: '/',
      maxAge: 0,
    });

    response.cookies.set('refreshToken', '', {
      httpOnly: true,
      path: '/',
      maxAge: 0,
    });

    return response;
  } catch (error: any) {
    console.error('Password change error:', error);
    return apiError('Server Error during password change', [{ message: error.message }]);
  }
}

// MECL LIMS — Authentication User Profile API Endpoint (Next.js Route Handler)
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/utils/apiResponse';
import { headers } from 'next/headers';

/**
 * GET: Retrieve the logged-in user profile details.
 */
export async function GET(request: NextRequest) {
  try {
    const headersList = await headers();
    const userId = headersList.get('x-user-id');

    if (!userId) {
      return apiError('Unauthorized', [{ message: 'Missing user identification header.' }], 401);
    }

    const user = await prisma.user.findUnique({
      where: { id: userId, isDeleted: false },
      select: {
        id: true,
        employeeCode: true,
        username: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        designation: true,
        department: true,
        profilePhotoPath: true,
        scannedSignaturePath: true,
        isActive: true,
        createdAt: true
      }
    });

    if (!user) {
      return apiError('User not found', [{ message: 'The request user record does not exist.' }], 404);
    }

    return apiSuccess(user, 'User profile retrieved successfully');
  } catch (error: any) {
    console.error('Profile fetch error:', error);
    return apiError('Server Error during profile fetch', [{ message: error.message }]);
  }
}

/**
 * PUT: Update user profile details.
 */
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

    const { firstName, lastName, phone } = await request.json();

    // Input validation
    if (!firstName || !lastName) {
      return apiError('Validation failed', [
        { field: 'firstName', message: 'First name is required.' },
        { field: 'lastName', message: 'Last name is required.' }
      ]);
    }

    // Update in database
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        firstName,
        lastName,
        phone
      },
      select: {
        id: true,
        employeeCode: true,
        username: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        designation: true,
        department: true,
        profilePhotoPath: true,
        scannedSignaturePath: true
      }
    });

    // Write audit log entry
    await prisma.auditLog.create({
      data: {
        userId,
        userName: username,
        userRole,
        action: 'UPDATE_PROFILE',
        module: 'AUTH',
        entityName: 'User',
        recordId: userId,
        newValues: JSON.stringify({ firstName, lastName, phone }),
        ipAddress: headersList.get('x-forwarded-for') || '127.0.0.1',
        userAgent: headersList.get('user-agent') || 'Unknown',
      }
    });

    return apiSuccess(updatedUser, 'User profile updated successfully');
  } catch (error: any) {
    console.error('Profile update error:', error);
    return apiError('Server Error during profile update', [{ message: error.message }]);
  }
}

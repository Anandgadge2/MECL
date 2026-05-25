// MECL LIMS — Authentication Login API Endpoint (Next.js Route Handler)
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { signAccessToken, signRefreshToken } from '@/lib/jwt';
import { apiSuccess, apiError } from '@/utils/apiResponse';
import bcrypt from 'bcryptjs';
import { headers } from 'next/headers';

const MAX_FAILED_ATTEMPTS = 5;

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json();

    // 1. INPUT VALIDATION
    if (!username || !password) {
      return apiError('Validation failed', [
        { field: 'username', message: 'Username is required.' },
        { field: 'password', message: 'Password is required.' },
      ]);
    }

    // 2. FETCH USER WITH ROLES & PERMISSIONS
    const user = await prisma.user.findUnique({
      where: { username, isDeleted: false },
      include: {
        userRoles: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: {
                    permission: true
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!user) {
      return apiError('Invalid credentials', [{ message: 'The username or password entered is incorrect.' }], 401);
    }

    // 3. CHECK STATUS & LOCK STATUS
    if (!user.isActive) {
      return apiError('Account deactivated', [{ message: 'Your account is deactivated. Please contact your LIMS administrator.' }], 403);
    }

    if (user.isLocked) {
      // Check if unlock time passed or locked indefinitely
      return apiError('Account locked', [{ message: 'Your account is locked due to multiple failed login attempts. Please contact admin.' }], 403);
    }

    // 4. VERIFY PASSWORD
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    const headersList = await headers();
    const ipAddress = headersList.get('x-forwarded-for') || '127.0.0.1';
    const userAgent = headersList.get('user-agent') || 'Unknown';

    if (!isPasswordValid) {
      // Increment failed login attempt
      const newFailedAttempts = user.failedLoginAttempts + 1;
      const shouldLock = newFailedAttempts >= MAX_FAILED_ATTEMPTS;

      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: newFailedAttempts,
          isLocked: shouldLock,
        },
      });

      // Log failed attempt audit
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          userName: user.username,
          userRole: user.userRoles[0]?.role.name || 'GUEST',
          action: 'LOGIN_FAILED',
          module: 'AUTH',
          entityName: 'User',
          recordId: user.id,
          newValues: JSON.stringify({ remarks: `Failed login attempt ${newFailedAttempts}/${MAX_FAILED_ATTEMPTS}` }),
          ipAddress,
          userAgent,
        },
      });

      if (shouldLock) {
        return apiError('Account locked', [{ message: 'Your account has been locked due to 5 failed login attempts. Contact administrator.' }], 403);
      }

      return apiError('Invalid credentials', [{ message: 'The username or password entered is incorrect.' }], 401);
    }

    // 5. EXTRACT ROLES & PERMISSIONS
    const rolesList = user.userRoles.map((ur) => ur.role.code);
    
    // De-duplicate permissions
    const permissionSet = new Set<string>();
    user.userRoles.forEach((ur) => {
      ur.role.rolePermissions.forEach((rp) => {
        if (rp.permission.code) {
          permissionSet.add(rp.permission.code);
        }
      });
    });
    const permissionsList = Array.from(permissionSet);

    // 6. GENERATE TOKENS
    const tokenPayload = {
      userId: user.id,
      username: user.username,
      email: user.email,
      roles: rolesList,
      permissions: permissionsList,
    };

    const accessToken = signAccessToken(tokenPayload);
    const refreshToken = signRefreshToken(user.id);

    // Save refresh token details in database
    const refreshTokenExpiry = new Date();
    refreshTokenExpiry.setDate(refreshTokenExpiry.getDate() + 7); // 7 days

    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: 0, // Reset failed attempts
        lastLoginAt: new Date(),
        refreshToken,
        refreshTokenExpiry,
      },
    });

    // 7. WRITE AUDIT LOG
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        userName: user.username,
        userRole: rolesList[0] || 'GUEST',
        action: 'LOGIN_SUCCESS',
        module: 'AUTH',
        entityName: 'User',
        recordId: user.id,
        ipAddress,
        userAgent,
      },
    });

    // 8. COMPOSE STANDARD COOKIES AND RESPONSE
    const response = apiSuccess(
      {
        user: {
          id: user.id,
          employeeCode: user.employeeCode,
          username: user.username,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          designation: user.designation,
          department: user.department,
          profilePhotoPath: user.profilePhotoPath,
          scannedSignaturePath: user.scannedSignaturePath,
        },
        roles: rolesList,
        permissions: permissionsList,
        token: accessToken
      },
      'User logged in successfully'
    );

    // Write Secure HTTP-Only Cookies
    const isProduction = process.env.NODE_ENV === 'production';
    
    response.cookies.set('accessToken', accessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      path: '/',
      maxAge: 15 * 60, // 15 mins in seconds
    });

    response.cookies.set('refreshToken', refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 days in seconds
    });

    return response;
  } catch (error: any) {
    console.error('Login error:', error);
    return apiError('Server Error during login', [{ message: error.message }]);
  }
}

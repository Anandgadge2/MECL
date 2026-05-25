// MECL LIMS — Token Refresh API Endpoint (Next.js Route Handler)
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken, signAccessToken, signRefreshToken } from '@/lib/jwt';
import { apiSuccess, apiError } from '@/utils/apiResponse';

export async function POST(request: NextRequest) {
  try {
    // 1. EXTRACT REFRESH TOKEN
    let refreshToken = request.cookies.get('refreshToken')?.value;

    // Fallback: Check request body
    if (!refreshToken) {
      try {
        const body = await request.json();
        refreshToken = body.refreshToken;
      } catch (e) {
        // Body was empty or invalid JSON
      }
    }

    if (!refreshToken) {
      return apiError('Missing refresh token', [{ message: 'Session expired or refresh token is missing.' }], 401);
    }

    // 2. CRYPTOGRAPHIC VERIFICATION
    const decoded = verifyToken(refreshToken);
    if (!decoded || !decoded.userId) {
      return apiError('Session expired', [{ message: 'Your login session is invalid or has expired.' }], 401);
    }

    // 3. RETRIEVE USER AND ENSURE MATCH
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId, isDeleted: false },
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

    if (!user || user.refreshToken !== refreshToken || !user.isActive || user.isLocked) {
      return apiError('Authentication failed', [{ message: 'Session is active on another device or has been revoked.' }], 401);
    }

    // Check database token expiration
    if (user.refreshTokenExpiry && Date.now() >= user.refreshTokenExpiry.getTime()) {
      return apiError('Session expired', [{ message: 'Your login session has expired. Please log in again.' }], 401);
    }

    // 4. SIGN ROTATED ACCESS & REFRESH TOKENS
    const rolesList = user.userRoles.map((ur) => ur.role.code);
    const permissionSet = new Set<string>();
    user.userRoles.forEach((ur) => {
      ur.role.rolePermissions.forEach((rp) => {
        if (rp.permission.code) {
          permissionSet.add(rp.permission.code);
        }
      });
    });
    const permissionsList = Array.from(permissionSet);

    const tokenPayload = {
      userId: user.id,
      username: user.username,
      email: user.email,
      roles: rolesList,
      permissions: permissionsList,
    };

    const newAccessToken = signAccessToken(tokenPayload);
    const newRefreshToken = signRefreshToken(user.id);

    // Save rotated refresh token details in database
    const newExpiry = new Date();
    newExpiry.setDate(newExpiry.getDate() + 7);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        refreshToken: newRefreshToken,
        refreshTokenExpiry: newExpiry,
      },
    });

    // 5. COMPOSE COOKIE-ROUTED RESPONSE
    const response = apiSuccess(
      {
        token: newAccessToken,
        roles: rolesList,
        permissions: permissionsList
      },
      'Token refreshed successfully'
    );

    const isProduction = process.env.NODE_ENV === 'production';

    response.cookies.set('accessToken', newAccessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      path: '/',
      maxAge: 15 * 60,
    });

    response.cookies.set('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });

    return response;
  } catch (error: any) {
    console.error('Token refresh error:', error);
    return apiError('Server Error during token refresh', [{ message: error.message }]);
  }
}

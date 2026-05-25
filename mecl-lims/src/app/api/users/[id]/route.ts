// MECL LIMS — API Route for Fetching, Updating and Deleting a Specific User
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/utils/apiResponse';
import * as z from 'zod';

const userUpdateSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  phone: z.string().optional().nullable(),
  designation: z.string().optional().nullable(),
  department: z.string().optional().nullable(),
  roleIds: z.array(z.string()).min(1, 'At least one role is required'),
  isActive: z.boolean(),
  isLocked: z.boolean()
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const user = await prisma.user.findFirst({
      where: {
        id,
        isDeleted: false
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
        isActive: true,
        isLocked: true,
        createdAt: true,
        userRoles: {
          select: {
            role: {
              select: {
                id: true,
                code: true,
                name: true
              }
            }
          }
        }
      }
    });

    if (!user) {
      return apiError('User not found', [{ message: 'The requested employee record does not exist or has been deleted.' }], 404);
    }

    const formattedUser = {
      ...user,
      roles: user.userRoles.map(ur => ur.role)
    };

    return apiSuccess(formattedUser, 'User profile fetched successfully');
  } catch (error: any) {
    return apiError('Failed to fetch user profile', [{ message: error.message }]);
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    // Verify user existence
    const userExists = await prisma.user.findFirst({
      where: { id, isDeleted: false }
    });
    if (!userExists) {
      return apiError('User not found', [{ message: 'Target user record not found.' }], 404);
    }

    // Validate inputs
    const result = userUpdateSchema.safeParse(body);
    if (!result.success) {
      const errorDetail = result.error.issues.map(err => ({
        field: String(err.path[0]),
        message: err.message
      }));
      return apiError('Validation failed', errorDetail, 400);
    }

    const { firstName, lastName, phone, designation, department, roleIds, isActive, isLocked } = result.error ? ({} as any) : result.data;

    // Run update in transaction to safely reset roles
    const updatedUser = await prisma.$transaction(async (tx) => {
      // 1. Update basic info
      const u = await tx.user.update({
        where: { id },
        data: {
          firstName,
          lastName,
          phone,
          designation,
          department,
          isActive,
          isLocked,
          failedLoginAttempts: isLocked ? undefined : 0 // Reset if unlocked
        }
      });

      // 2. Clear previous role bindings
      await tx.userRole.deleteMany({
        where: { userId: id }
      });

      // 3. Set new roles
      for (const roleId of roleIds) {
        await tx.userRole.create({
          data: {
            userId: id,
            roleId
          }
        });
      }

      return u;
    });

    // Extract user info from headers for auditing
    const userIdVal = request.headers.get('x-user-id');
    const userNameVal = request.headers.get('x-user-username') || 'SYSTEM';
    const rolesStrVal = request.headers.get('x-user-roles') || '[]';
    const userRoleVal = JSON.parse(rolesStrVal)[0] || 'SYSTEM';

    // Write audit log
    await prisma.auditLog.create({
      data: {
        userId: userIdVal,
        userName: userNameVal,
        userRole: userRoleVal,
        action: 'UPDATE_USER',
        module: 'USER_MANAGEMENT',
        entityName: 'User',
        recordId: id,
        newValues: JSON.stringify({ details: `Updated details and roles for user ${userExists.username} (${userExists.employeeCode})` }),
        ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1'
      }
    });

    const { passwordHash: _, ...userWithoutPassword } = updatedUser as any;
    return apiSuccess(userWithoutPassword, 'Employee record updated successfully');
  } catch (error: any) {
    return apiError('Failed to update employee details', [{ message: error.message }]);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Find and check user
    const user = await prisma.user.findFirst({
      where: { id, isDeleted: false }
    });
    if (!user) {
      return apiError('User not found', [{ message: 'User already deleted or does not exist.' }], 404);
    }

    // Prevent self-deletion
    const requestingUserId = request.headers.get('x-user-id');
    if (requestingUserId === id) {
      return apiError('Forbidden action', [{ message: 'Self-deletion of the currently logged-in account is strictly prohibited.' }], 403);
    }

    // Soft delete
    await prisma.user.update({
      where: { id },
      data: {
        isDeleted: true,
        isActive: false
      }
    });

    // Extract user info from headers for auditing
    const reqUserName = request.headers.get('x-user-username') || 'SYSTEM';
    const reqRolesStr = request.headers.get('x-user-roles') || '[]';
    const reqUserRole = JSON.parse(reqRolesStr)[0] || 'SYSTEM';

    // Write audit log
    await prisma.auditLog.create({
      data: {
        userId: requestingUserId,
        userName: reqUserName,
        userRole: reqUserRole,
        action: 'DELETE_USER',
        module: 'USER_MANAGEMENT',
        entityName: 'User',
        recordId: id,
        newValues: JSON.stringify({ details: `Soft deleted user ${user.username} (${user.employeeCode})` }),
        ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1'
      }
    });

    return apiSuccess(null, `Employee ${user.firstName} ${user.lastName} has been deleted successfully`);
  } catch (error: any) {
    return apiError('Failed to delete employee account', [{ message: error.message }]);
  }
}

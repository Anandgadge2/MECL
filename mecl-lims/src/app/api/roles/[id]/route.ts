// MECL LIMS — API Route for Fetching, Updating, and Deleting a Specific Role
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/utils/apiResponse';
import * as z from 'zod';

const roleUpdateSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional().nullable(),
  isActive: z.boolean(),
  permissionIds: z.array(z.string())
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const role = await prisma.role.findUnique({
      where: { id },
      include: {
        rolePermissions: {
          select: {
            permissionId: true
          }
        }
      }
    });

    if (!role) {
      return apiError('Role not found', [{ message: 'Target security role does not exist.' }], 404);
    }

    // Fetch all system permissions to make it easy for UI check-boxes
    const allPermissions = await prisma.permission.findMany({
      orderBy: [
        { module: 'asc' },
        { code: 'asc' }
      ]
    });

    // Flatten role permissions to simple IDs array
    const formattedRole = {
      id: role.id,
      code: role.code,
      name: role.name,
      description: role.description,
      isActive: role.isActive,
      createdAt: role.createdAt,
      permissionIds: role.rolePermissions.map(rp => rp.permissionId)
    };

    return apiSuccess({
      role: formattedRole,
      allPermissions
    }, 'Role detail fetched successfully');
  } catch (error: any) {
    return apiError('Failed to fetch role details', [{ message: error.message }]);
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const roleExists = await prisma.role.findUnique({ where: { id } });
    if (!roleExists) {
      return apiError('Role not found', [{ message: 'Target security role not found.' }], 404);
    }

    // Prevent modifying the SUPER_ADMIN role bindings for safety
    if (roleExists.code === 'SUPER_ADMIN') {
      return apiError('Forbidden action', [{ message: 'Editing the primary SUPER_ADMIN system role is forbidden.' }], 403);
    }

    const result = roleUpdateSchema.safeParse(body);
    if (!result.success) {
      const errorDetail = result.error.issues.map(err => ({
        field: String(err.path[0]),
        message: err.message
      }));
      return apiError('Validation failed', errorDetail, 400);
    }

    const { name, description, isActive, permissionIds } = result.data;

    // Execute in transaction
    const updatedRole = await prisma.$transaction(async (tx) => {
      // 1. Update basic info
      const r = await tx.role.update({
        where: { id },
        data: { name, description, isActive }
      });

      // 2. Clear previous permission mappings
      await tx.rolePermission.deleteMany({
        where: { roleId: id }
      });

      // 3. Set new permission mapping
      for (const permissionId of permissionIds) {
        await tx.rolePermission.create({
          data: {
            roleId: id,
            permissionId
          }
        });
      }

      return r;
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
        action: 'UPDATE_ROLE',
        module: 'ROLE_MANAGEMENT',
        entityName: 'Role',
        recordId: id,
        newValues: JSON.stringify({ details: `Updated details and permissions for role ${roleExists.code} (${name})` }),
        ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1'
      }
    });

    return apiSuccess(updatedRole, 'Role permissions updated successfully');
  } catch (error: any) {
    return apiError('Failed to update role details', [{ message: error.message }]);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const role = await prisma.role.findUnique({
      where: { id },
      include: {
        _count: {
          select: { userRoles: true }
        }
      }
    });

    if (!role) {
      return apiError('Role not found', [{ message: 'Target security role does not exist.' }], 404);
    }

    // Safety checks:
    // 1. Prevent deleting critical seed roles
    if (['SUPER_ADMIN', 'ADMIN', 'CHEMIST', 'REVIEWER', 'APPROVER'].includes(role.code)) {
      return apiError('Forbidden action', [{ message: 'System core workflow roles cannot be deleted.' }], 403);
    }

    // 2. Prevent deleting roles with active user assignments
    if (role._count.userRoles > 0) {
      return apiError('Conflict: Active dependencies', [
        { message: `Cannot delete role. There are currently ${role._count.userRoles} employees assigned to this role.` }
      ], 409);
    }

    // Hard delete role
    await prisma.role.delete({ where: { id } });

    // Extract user info from headers for auditing
    const reqUserId = request.headers.get('x-user-id');
    const reqUserName = request.headers.get('x-user-username') || 'SYSTEM';
    const reqRolesStr = request.headers.get('x-user-roles') || '[]';
    const reqUserRole = JSON.parse(reqRolesStr)[0] || 'SYSTEM';

    // Write audit log
    await prisma.auditLog.create({
      data: {
        userId: reqUserId,
        userName: reqUserName,
        userRole: reqUserRole,
        action: 'DELETE_ROLE',
        module: 'ROLE_MANAGEMENT',
        entityName: 'Role',
        recordId: id,
        newValues: JSON.stringify({ details: `Hard deleted role ${role.code} (${role.name})` }),
        ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1'
      }
    });

    return apiSuccess(null, `Security role ${role.name} has been deleted successfully`);
  } catch (error: any) {
    return apiError('Failed to delete security role', [{ message: error.message }]);
  }
}

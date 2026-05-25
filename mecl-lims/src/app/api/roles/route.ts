// MECL LIMS — API Route for Listing and Creating Roles
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/utils/apiResponse';
import * as z from 'zod';

const roleCreateSchema = z.object({
  code: z.string().min(2, 'Code must be at least 2 characters').toUpperCase(),
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional().nullable(),
  permissionIds: z.array(z.string()).optional()
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const all = searchParams.get('all') === 'true';

    // Simplified list for dropdown elements
    if (all) {
      const roles = await prisma.role.findMany({
        where: { isActive: true },
        select: { id: true, code: true, name: true }
      });
      return apiSuccess(roles, 'Dropdown roles list fetched successfully');
    }

    // Comprehensive list with statistics
    const roles = await prisma.role.findMany({
      select: {
        id: true,
        code: true,
        name: true,
        description: true,
        isActive: true,
        createdAt: true,
        _count: {
          select: {
            rolePermissions: true,
            userRoles: true
          }
        }
      },
      orderBy: { code: 'asc' }
    });

    const formattedRoles = roles.map(r => ({
      id: r.id,
      code: r.code,
      name: r.name,
      description: r.description,
      isActive: r.isActive,
      createdAt: r.createdAt,
      permissionsCount: r._count.rolePermissions,
      usersCount: r._count.userRoles
    }));

    return apiSuccess(formattedRoles, 'Roles list fetched successfully');
  } catch (error: any) {
    return apiError('Failed to retrieve system roles list', [{ message: error.message }]);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate inputs
    const result = roleCreateSchema.safeParse(body);
    if (!result.success) {
      const errorDetail = result.error.issues.map(err => ({
        field: String(err.path[0]),
        message: err.message
      }));
      return apiError('Validation failed', errorDetail, 400);
    }

    const { code, name, description, permissionIds = [] } = result.data;

    // Check conflict
    const existingRole = await prisma.role.findUnique({
      where: { code }
    });
    if (existingRole) {
      return apiError('Role code conflict', [{ message: `A role with code ${code} already exists.` }], 409);
    }

    const newRole = await prisma.$transaction(async (tx) => {
      // 1. Create primary record
      const role = await tx.role.create({
        data: { code, name, description, isActive: true }
      });

      // 2. Map permission bindings
      for (const permissionId of permissionIds) {
        await tx.rolePermission.create({
          data: {
            roleId: role.id,
            permissionId
          }
        });
      }

      return role;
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
        action: 'CREATE_ROLE',
        module: 'ROLE_MANAGEMENT',
        entityName: 'Role',
        recordId: newRole.id,
        newValues: JSON.stringify({ details: `Created new security role ${code} (${name}) with ${permissionIds.length} permissions` }),
        ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1'
      }
    });

    return apiSuccess(newRole, 'Role registered successfully', undefined, 201);
  } catch (error: any) {
    return apiError('Failed to register security role', [{ message: error.message }]);
  }
}

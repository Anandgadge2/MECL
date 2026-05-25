// MECL LIMS — API Route for Listing and Creating Users
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/utils/apiResponse';
import bcrypt from 'bcryptjs';
import * as z from 'zod';

// Form validation schema for creating user
const userCreateSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  phone: z.string().optional().nullable(),
  designation: z.string().optional().nullable(),
  department: z.string().optional().nullable(),
  roleIds: z.array(z.string()).min(1, 'At least one role is required')
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search') || '';
    const roleId = searchParams.get('roleId') || '';
    const status = searchParams.get('status') || '';
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = (searchParams.get('sortOrder') || 'desc') as 'asc' | 'desc';

    const offset = (page - 1) * limit;

    // Build Prisma query clauses
    const where: any = {
      isDeleted: false
    };

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { username: { contains: search, mode: 'insensitive' } },
        { employeeCode: { contains: search, mode: 'insensitive' } }
      ];
    }

    if (roleId) {
      where.userRoles = {
        some: {
          roleId: roleId
        }
      };
    }

    if (status === 'active') {
      where.isActive = true;
      where.isLocked = false;
    } else if (status === 'inactive') {
      where.isActive = false;
    } else if (status === 'locked') {
      where.isLocked = true;
    }

    // Fetch total count
    const totalRecords = await prisma.user.count({ where });

    // Fetch paginated records
    const users = await prisma.user.findMany({
      where,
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
      },
      orderBy: {
        [sortBy]: sortOrder
      },
      skip: offset,
      take: limit
    });

    const totalPages = Math.ceil(totalRecords / limit) || 1;

    // Flatten userRoles structure for frontend convenience
    const formattedUsers = users.map(u => ({
      ...u,
      roles: u.userRoles.map(ur => ur.role)
    }));

    return apiSuccess(formattedUsers, 'Users fetched successfully', {
      page,
      limit,
      totalRecords,
      totalPages
    });
  } catch (error: any) {
    return apiError('Failed to fetch user directory', [{ message: error.message }]);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate inputs
    const result = userCreateSchema.safeParse(body);
    if (!result.success) {
      const errorDetail = result.error.issues.map(err => ({
        field: String(err.path[0]),
        message: err.message
      }));
      return apiError('Validation failed', errorDetail, 400);
    }

    const { username, email, password, firstName, lastName, phone, designation, department, roleIds } = result.data;

    // Check unique constraints
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { username: { equals: username, mode: 'insensitive' } },
          { email: { equals: email, mode: 'insensitive' } }
        ]
      }
    });

    if (existingUser) {
      return apiError('User registration conflict', [
        { message: 'Username or Email is already registered in LIMS.' }
      ], 409);
    }

    // Auto-generate employeeCode: search for the last code and increment
    const lastUser = await prisma.user.findFirst({
      orderBy: { employeeCode: 'desc' },
      where: { employeeCode: { startsWith: 'EMP' } }
    });

    let nextNum = 1;
    if (lastUser) {
      const match = lastUser.employeeCode.match(/EMP-?(\d+)/);
      if (match) {
        nextNum = parseInt(match[1]) + 1;
      }
    }
    const employeeCode = `EMP-${String(nextNum).padStart(3, '0')}`;

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create user and roles inside transaction
    const newUser = await prisma.$transaction(async (tx) => {
      // 1. Create primary record
      const user = await tx.user.create({
        data: {
          employeeCode,
          username,
          email,
          passwordHash,
          firstName,
          lastName,
          phone,
          designation,
          department,
          isActive: true
        }
      });

      // 2. Map role entities
      for (const roleId of roleIds) {
        await tx.userRole.create({
          data: {
            userId: user.id,
            roleId
          }
        });
      }

      return user;
    });

    // Extract user info from headers for auditing
    const userIdVal = request.headers.get('x-user-id');
    const userNameVal = request.headers.get('x-user-username') || 'SYSTEM';
    const rolesStrVal = request.headers.get('x-user-roles') || '[]';
    const userRoleVal = JSON.parse(rolesStrVal)[0] || 'SYSTEM';

    // Audit log helper (optional, can be integrated or just raw inserted)
    await prisma.auditLog.create({
      data: {
        userId: userIdVal,
        userName: userNameVal,
        userRole: userRoleVal,
        action: 'CREATE_USER',
        module: 'USER_MANAGEMENT',
        entityName: 'User',
        recordId: newUser.id,
        newValues: JSON.stringify({ details: `Created user ${username} (${employeeCode})` }),
        ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1'
      }
    });

    const { passwordHash: _, ...userWithoutPassword } = newUser as any;

    return apiSuccess(userWithoutPassword, 'Employee registration completed successfully', undefined, 201);
  } catch (error: any) {
    return apiError('Failed to create new user account', [{ message: error.message }]);
  }
}

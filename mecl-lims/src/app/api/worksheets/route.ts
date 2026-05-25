// MECL LIMS — API Route for Chemist Worksheets
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/utils/apiResponse';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = (searchParams.get('sortOrder') || 'desc') as 'asc' | 'desc';

    const offset = (page - 1) * limit;

    // RBAC: If logged-in user is a chemist (and not super admin), restrict to their assigned tasks
    const userId = request.headers.get('x-user-id') || '';
    const rolesStr = request.headers.get('x-user-roles') || '[]';
    
    let roles: string[] = [];
    try {
      roles = JSON.parse(rolesStr);
    } catch {
      roles = [];
    }

    const isSuperAdmin = roles.includes('SUPER_ADMIN');
    const isChemistOnly = roles.includes('CHEMIST') && !isSuperAdmin;

    const where: any = {};

    if (isChemistOnly && userId) {
      where.jobAllotment = {
        assignedChemistId: userId
      };
    }

    if (status) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { jobAllotment: { jobNumber: { contains: search, mode: 'insensitive' } } },
        { parameter: { code: { contains: search, mode: 'insensitive' } } },
        { parameter: { name: { contains: search, mode: 'insensitive' } } }
      ];
    }

    const totalRecords = await prisma.worksheet.count({ where });

    const worksheets = await prisma.worksheet.findMany({
      where,
      include: {
        jobAllotment: {
          select: { 
            id: true, 
            jobNumber: true, 
            assignedChemistId: true, 
            allotmentDate: true,
            chemist: { select: { firstName: true, lastName: true } }
          }
        },
        parameter: {
          select: { id: true, code: true, name: true, unit: { select: { symbol: true } } }
        },
        testMethod: {
          select: { id: true, code: true, name: true }
        },
        _count: { select: { results: true } }
      },
      orderBy: {
        [sortBy]: sortOrder
      },
      skip: offset,
      take: limit
    });

    const totalPages = Math.ceil(totalRecords / limit) || 1;

    return apiSuccess(worksheets, 'Worksheets retrieved successfully', {
      page,
      limit,
      totalRecords,
      totalPages
    });
  } catch (error: any) {
    return apiError('Failed to fetch worksheets directory', [{ message: error.message }]);
  }
}

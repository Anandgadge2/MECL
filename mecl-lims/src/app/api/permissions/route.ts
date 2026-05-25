// MECL LIMS — API Route for Listing All Permissions
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/utils/apiResponse';

export async function GET(request: NextRequest) {
  try {
    const permissions = await prisma.permission.findMany({
      orderBy: [
        { module: 'asc' },
        { code: 'asc' }
      ]
    });
    return apiSuccess(permissions, 'Permissions list fetched successfully');
  } catch (error: any) {
    return apiError('Failed to fetch permissions', [{ message: error.message }]);
  }
}

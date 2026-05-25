// MECL LIMS — API Route for Exploration Projects Master Directory
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/utils/apiResponse';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const areaId = searchParams.get('areaId') || '';
    const all = searchParams.get('all') === 'true';

    const where: any = {
      isDeleted: false,
      isActive: true
    };

    if (areaId) {
      where.areaId = areaId;
    }

    if (all) {
      const projects = await prisma.project.findMany({
        where,
        select: { id: true, code: true, name: true, areaId: true },
        orderBy: { name: 'asc' }
      });
      return apiSuccess(projects, 'Dropdown projects fetched successfully');
    }

    const projects = await prisma.project.findMany({
      where,
      include: {
        area: {
          select: { id: true, code: true, name: true }
        }
      },
      orderBy: { name: 'asc' }
    });

    return apiSuccess(projects, 'Projects master data fetched successfully');
  } catch (error: any) {
    return apiError('Failed to fetch projects master data', [{ message: error.message }]);
  }
}

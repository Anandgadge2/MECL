// MECL LIMS — API Route for Exploration Regions Master Directory
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/utils/apiResponse';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const all = searchParams.get('all') === 'true';

    const where = { isDeleted: false, isActive: true };

    if (all) {
      const areas = await prisma.area.findMany({
        where,
        select: { id: true, code: true, name: true },
        orderBy: { name: 'asc' }
      });
      return apiSuccess(areas, 'Dropdown areas fetched successfully');
    }

    const areas = await prisma.area.findMany({
      where,
      include: {
        projects: {
          where: { isDeleted: false, isActive: true },
          select: { id: true, code: true, name: true }
        }
      },
      orderBy: { name: 'asc' }
    });

    return apiSuccess(areas, 'Areas master data fetched successfully');
  } catch (error: any) {
    return apiError('Failed to fetch regions master data', [{ message: error.message }]);
  }
}

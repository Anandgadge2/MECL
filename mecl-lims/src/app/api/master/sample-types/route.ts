// MECL LIMS — API Route for Sample Types Master Directory
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/utils/apiResponse';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const all = searchParams.get('all') === 'true';

    const where = { isDeleted: false, isActive: true };

    if (all) {
      const sampleTypes = await prisma.sampleType.findMany({
        where,
        select: { id: true, code: true, name: true },
        orderBy: { name: 'asc' }
      });
      return apiSuccess(sampleTypes, 'Dropdown sample types fetched successfully');
    }

    const sampleTypes = await prisma.sampleType.findMany({
      where,
      include: {
        _count: {
          select: { parameterGroups: true, sampleRegistrations: true }
        }
      },
      orderBy: { name: 'asc' }
    });

    return apiSuccess(sampleTypes, 'Sample types master data fetched successfully');
  } catch (error: any) {
    return apiError('Failed to fetch sample types master data', [{ message: error.message }]);
  }
}

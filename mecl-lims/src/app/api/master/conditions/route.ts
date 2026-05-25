// MECL LIMS — API Route for Sample Receiving Conditions Master Directory
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/utils/apiResponse';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const all = searchParams.get('all') === 'true';

    const where = { isDeleted: false, isActive: true };

    if (all) {
      const conditions = await prisma.sampleCondition.findMany({
        where,
        select: { id: true, name: true },
        orderBy: { name: 'asc' }
      });
      return apiSuccess(conditions, 'Dropdown conditions fetched successfully');
    }

    const conditions = await prisma.sampleCondition.findMany({
      where,
      orderBy: { name: 'asc' }
    });

    return apiSuccess(conditions, 'Sample conditions master data fetched successfully');
  } catch (error: any) {
    return apiError('Failed to fetch sample conditions master data', [{ message: error.message }]);
  }
}

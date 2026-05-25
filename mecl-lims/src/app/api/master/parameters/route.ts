// MECL LIMS — API Route for Assay Parameters Master Directory
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/utils/apiResponse';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const sampleTypeId = searchParams.get('sampleTypeId') || '';
    const all = searchParams.get('all') === 'true';

    // 1. FILTER BY SAMPLE TYPE (through parameter groups)
    if (sampleTypeId) {
      // Find parameter groups for this sample type
      const groups = await prisma.parameterGroup.findMany({
        where: {
          sampleTypeId,
          isActive: true,
          isDeleted: false
        },
        include: {
          groupItems: {
            include: {
              parameter: {
                include: {
                  unit: true,
                  testMethod: true
                }
              }
            }
          }
        }
      });

      // Flatten parameters and eliminate duplicates
      const parametersMap = new Map<string, any>();
      for (const group of groups) {
        for (const item of group.groupItems) {
          const p = item.parameter;
          if (p && p.isActive && !p.isDeleted) {
            parametersMap.set(p.id, {
              id: p.id,
              code: p.code,
              name: p.name,
              isNabl: p.isNabl,
              defaultDetectionLimit: p.defaultDetectionLimit,
              resultType: p.resultType,
              unit: p.unit?.symbol || p.unit?.code || '',
              testMethod: p.testMethod?.code || p.testMethod?.name || '',
              groupName: group.name
            });
          }
        }
      }

      return apiSuccess(Array.from(parametersMap.values()), 'Filtered sample parameters fetched successfully');
    }

    // 2. dropdown simplified format
    if (all) {
      const parameters = await prisma.parameter.findMany({
        where: { isActive: true, isDeleted: false },
        select: { id: true, code: true, name: true },
        orderBy: { displayOrder: 'asc' }
      });
      return apiSuccess(parameters, 'Dropdown parameters fetched successfully');
    }

    // 3. Complete list
    const parameters = await prisma.parameter.findMany({
      where: { isActive: true, isDeleted: false },
      include: {
        unit: {
          select: { id: true, code: true, name: true, symbol: true }
        },
        testMethod: {
          select: { id: true, code: true, name: true }
        }
      },
      orderBy: { displayOrder: 'asc' }
    });

    return apiSuccess(parameters, 'All parameters master data fetched successfully');
  } catch (error: any) {
    return apiError('Failed to fetch chemical parameters master list', [{ message: error.message }]);
  }
}

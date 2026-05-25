// MECL LIMS — API Route for Fetching Specific Job Allotment Profile
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/utils/apiResponse';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const job = await prisma.jobAllotment.findUnique({
      where: { id },
      include: {
        registration: {
          include: {
            customer: true,
            sampleType: true,
            area: true,
            project: true
          }
        },
        chemist: {
          select: { id: true, firstName: true, lastName: true, employeeCode: true, email: true }
        },
        items: {
          include: {
            sampleItem: true,
            parameter: {
              include: {
                unit: true,
                testMethod: true
              }
            }
          }
        },
        worksheets: {
          include: {
            parameter: true,
            testMethod: true
          }
        }
      }
    });

    if (!job) {
      return apiError('Job allotment not found', [{ message: 'Requested job assignment records do not exist.' }], 404);
    }

    return apiSuccess(job, 'Job allotment details fetched successfully');
  } catch (error: any) {
    return apiError('Failed to fetch job details', [{ message: error.message }]);
  }
}

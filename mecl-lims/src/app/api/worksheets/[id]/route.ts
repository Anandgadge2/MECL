// MECL LIMS — API Route for Fetching, Saving and Submitting Worksheet Results
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/utils/apiResponse';
import * as z from 'zod';

const saveResultsSchema = z.object({
  results: z.array(z.object({
    id: z.string().min(1, 'Result ID is required'),
    resultValue: z.string().optional().nullable(),
    isBdl: z.boolean(),
    mineralPhases: z.string().optional().nullable(),
    remarks: z.string().optional().nullable()
  }))
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const worksheet = await prisma.worksheet.findUnique({
      where: { id },
      include: {
        jobAllotment: {
          include: {
            registration: {
              select: { registrationNumber: true, sampleType: { select: { name: true } } }
            },
            chemist: {
              select: { firstName: true, lastName: true, employeeCode: true }
            }
          }
        },
        parameter: {
          include: { unit: true, testMethod: true }
        },
        testMethod: true,
        results: {
          orderBy: { sampleItem: { serialNumber: 'asc' } },
          include: {
            sampleItem: {
              select: { id: true, usc: true, serialNumber: true }
            }
          }
        }
      }
    });

    if (!worksheet) {
      return apiError('Worksheet not found', [{ message: 'The requested worksheet record does not exist.' }], 404);
    }

    return apiSuccess(worksheet, 'Worksheet details fetched successfully');
  } catch (error: any) {
    return apiError('Failed to fetch worksheet details', [{ message: error.message }]);
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const worksheet = await prisma.worksheet.findUnique({ where: { id } });
    if (!worksheet) {
      return apiError('Worksheet not found', [], 404);
    }

    if (worksheet.status === 'Submitted') {
      return apiError('Forbidden edit', [{ message: 'Submitted worksheets are locked and cannot be edited.' }], 403);
    }

    const result = saveResultsSchema.safeParse(body);
    if (!result.success) {
      return apiError('Validation failed', [{ message: 'Invalid results payload structure.' }], 400);
    }

    const { results } = result.data;
    const userId = request.headers.get('x-user-id') || 'SYSTEM';

    // Batch update results inside a transaction
    await prisma.$transaction(async (tx) => {
      for (const res of results) {
        await tx.worksheetResult.update({
          where: { id: res.id },
          data: {
            resultValue: res.resultValue || null,
            isBdl: res.isBdl,
            mineralPhases: res.mineralPhases || null,
            remarks: res.remarks || null,
            status: 'Saved'
          }
        });
      }

      // Update worksheet status to Saved if it was Draft
      if (worksheet.status === 'Draft') {
        await tx.worksheet.update({
          where: { id },
          data: { 
            status: 'Saved',
            updatedBy: userId
          }
        });
      }
    });

    return apiSuccess(null, 'Worksheet results saved successfully as draft');
  } catch (error: any) {
    return apiError('Failed to save worksheet results', [{ message: error.message }]);
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userId = request.headers.get('x-user-id') || 'SYSTEM';

    const worksheet = await prisma.worksheet.findUnique({ 
      where: { id },
      include: {
        results: true
      }
    });
    if (!worksheet) {
      return apiError('Worksheet not found', [], 404);
    }

    if (worksheet.status === 'Submitted') {
      return apiError('Already submitted', [{ message: 'This worksheet has already been submitted for review.' }], 400);
    }

    // Validation: make sure all results have been entered
    const incompleteResults = worksheet.results.filter(r => r.resultValue === null && !r.isBdl);
    if (incompleteResults.length > 0) {
      return apiError('Incomplete worksheet', [
        { message: `Cannot submit worksheet. There are ${incompleteResults.length} samples with missing chemistry values.` }
      ], 400);
    }

    // Submit and trigger ReviewRequest in transaction
    const submittedWorksheet = await prisma.$transaction(async (tx) => {
      // 1. Update worksheet status
      const ws = await tx.worksheet.update({
        where: { id },
        data: {
          status: 'Submitted',
          submittedAt: new Date(),
          submittedBy: userId,
          updatedBy: userId
        }
      });

      // 2. Find Reviewing Authority (REVIEWER) to assign
      const reviewer = await tx.user.findFirst({
        where: {
          userRoles: {
            some: {
              role: {
                code: 'REVIEWER'
              }
            }
          },
          isActive: true,
          isDeleted: false
        }
      });

      if (!reviewer) {
        throw new Error('No active Reviewing Authority (REVIEWER) found in the system.');
      }

      // 3. Create Review Request
      await tx.reviewRequest.create({
        data: {
          worksheetId: id,
          reviewerId: reviewer.id,
          status: 'Pending',
          createdAt: new Date()
        }
      });

      // 3. Update result item statuses
      await tx.worksheetResult.updateMany({
        where: { worksheetId: id },
        data: { status: 'Submitted' }
      });

      return ws;
    });

    // Extract user info from headers for auditing
    const userName = request.headers.get('x-user-username') || 'SYSTEM';
    const rolesStr = request.headers.get('x-user-roles') || '[]';
    const userRole = JSON.parse(rolesStr)[0] || 'SYSTEM';

    // Write audit log
    await prisma.auditLog.create({
      data: {
        userId: userId === 'SYSTEM' ? null : userId,
        userName,
        userRole,
        action: 'SUBMIT_WORKSHEET',
        module: 'RESULTS_ENTRY',
        entityName: 'Worksheet',
        recordId: id,
        newValues: JSON.stringify({ details: `Submitted chemist worksheet ${id} for review.` }),
        ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1'
      }
    });

    return apiSuccess(submittedWorksheet, 'Worksheet submitted for peer review successfully');
  } catch (error: any) {
    return apiError('Failed to submit worksheet', [{ message: error.message }]);
  }
}

// MECL LIMS — API Route for Processing Review Requests (Approve / Return)
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/utils/apiResponse';
import * as z from 'zod';

const reviewActionSchema = z.object({
  action: z.enum(['Approve', 'Return']),
  comments: z.string().min(3, 'Comments/Reason must be at least 3 characters')
});

type PrismaTransactionClient = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const reviewRequest = await prisma.reviewRequest.findUnique({
      where: { id },
      include: {
        worksheet: {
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
            results: {
              orderBy: { sampleItem: { serialNumber: 'asc' } },
              include: {
                sampleItem: { select: { usc: true, serialNumber: true } }
              }
            }
          }
        }
      }
    });

    if (!reviewRequest) {
      return apiError('Review request not found', [], 404);
    }

    return apiSuccess(reviewRequest, 'Review request details retrieved successfully');
  } catch (error: any) {
    return apiError('Failed to retrieve review details', [{ message: error.message }]);
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const result = reviewActionSchema.safeParse(body);
    if (!result.success) {
      const errorDetail = result.error.issues.map(err => ({
        field: String(err.path[0]),
        message: err.message
      }));
      return apiError('Validation failed', errorDetail, 400);
    }

    const { action, comments } = result.data;
    const userId = request.headers.get('x-user-id') || 'SYSTEM';

    const reviewRequest = await prisma.reviewRequest.findUnique({
      where: { id },
      include: { worksheet: true }
    });

    if (!reviewRequest) {
      return apiError('Review request not found', [], 404);
    }

    if (reviewRequest.status !== 'Pending') {
      return apiError('Already processed', [{ message: 'This review request has already been processed.' }], 400);
    }

    const processedReview = await prisma.$transaction(async (tx: PrismaTransactionClient) => {
      if (action === 'Approve') {
        // 1. Update review request
        const rev = await tx.reviewRequest.update({
          where: { id },
          data: {
            status: 'Reviewed',
            reviewerId: userId,
            reviewedAt: new Date(),
            reviewComments: comments
          }
        });

        // 2. Update worksheet status
        await tx.worksheet.update({
          where: { id: reviewRequest.worksheetId },
          data: { 
            status: 'Reviewed',
            updatedBy: userId
          }
        });

        // 3. Update worksheet results status
        await tx.worksheetResult.updateMany({
          where: { worksheetId: reviewRequest.worksheetId },
          data: { status: 'Reviewed' }
        });

        // 4. Find Approving Authority (APPROVER) to assign
        const approver = await tx.user.findFirst({
          where: {
            userRoles: {
              some: {
                role: {
                  code: 'APPROVER'
                }
              }
            },
            isActive: true,
            isDeleted: false
          }
        });

        if (!approver) {
          throw new Error('No active Approving Authority (APPROVER) found in the system.');
        }

        // 5. Create Approval Request for Approving Authority
        await tx.approvalRequest.create({
          data: {
            reviewRequestId: id,
            worksheetId: reviewRequest.worksheetId,
            approverId: approver.id,
            status: 'Pending',
            createdAt: new Date()
          }
        });

        return rev;
      } else {
        // Return to chemist
        const rev = await tx.reviewRequest.update({
          where: { id },
          data: {
            status: 'Returned',
            reviewerId: userId,
            reviewedAt: new Date(),
            returnReason: comments
          }
        });

        // Update worksheet back to Saved/Draft
        await tx.worksheet.update({
          where: { id: reviewRequest.worksheetId },
          data: { 
            status: 'Draft', // Set to Draft so chemist can edit
            internalRemarks: `Returned by reviewer: ${comments}`,
            updatedBy: userId
          }
        });

        // Reset worksheet results status back to Pending
        await tx.worksheetResult.updateMany({
          where: { worksheetId: reviewRequest.worksheetId },
          data: { status: 'Pending' }
        });

        return rev;
      }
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
        action: action === 'Approve' ? 'APPROVE_REVIEW' : 'RETURN_REVIEW',
        module: 'RESULTS_REVIEW',
        entityName: 'ReviewRequest',
        recordId: id,
        newValues: JSON.stringify({ details: `Processed review for worksheet ${reviewRequest.worksheetId}. Action: ${action}` }),
        ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1'
      }
    });

    return apiSuccess(processedReview, `Worksheet review processed successfully: ${action === 'Approve' ? 'Approved & forwarded' : 'Returned to analyst'}`);
  } catch (error: any) {
    return apiError('Failed to process review action', [{ message: error.message }]);
  }
}

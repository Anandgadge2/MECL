// MECL LIMS — API Route for Fetching, Updating, and Cancelling a Specific Sample Batch
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/utils/apiResponse';
import * as z from 'zod';

const cancelSchema = z.object({
  cancellationReason: z.string().min(3, 'Cancellation reason must be at least 3 characters')
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const registration = await prisma.sampleRegistration.findFirst({
      where: { id, isDeleted: false },
      include: {
        customer: true,
        address: true,
        contact: true,
        sampleType: true,
        area: true,
        project: true,
        condition: true,
        items: {
          orderBy: { serialNumber: 'asc' },
          include: {
            parameters: {
              include: {
                parameter: {
                  include: {
                    unit: true,
                    testMethod: true
                  }
                }
              }
            },
            qrCode: true
          }
        }
      }
    });

    if (!registration) {
      return apiError('Sample registration batch not found', [{ message: 'The requested registration record does not exist or has been deleted.' }], 404);
    }

    return apiSuccess(registration, 'Sample registration batch details fetched successfully');
  } catch (error: any) {
    return apiError('Failed to fetch sample registration details', [{ message: error.message }]);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const result = cancelSchema.safeParse(body);
    if (!result.success) {
      return apiError('Reason required', [{ message: 'A valid cancellation reason is required to cancel this sample batch.' }], 400);
    }

    const { cancellationReason } = result.data;
    const userId = request.headers.get('x-user-id') || 'SYSTEM';

    // Verify registration status (Cannot cancel if already completed or synced with SAP)
    const reg = await prisma.sampleRegistration.findFirst({
      where: { id, isDeleted: false }
    });

    if (!reg) {
      return apiError('Sample registration not found', [], 404);
    }

    if (['Completed', 'Approved', 'SapSynced'].includes(reg.status)) {
      return apiError('Forbidden cancellation', [
        { message: `This sample registration is in '${reg.status}' status and cannot be cancelled.` }
      ], 403);
    }

    // Update registration and items to cancelled in transaction
    const cancelledReg = await prisma.$transaction(async (tx) => {
      const r = await tx.sampleRegistration.update({
        where: { id },
        data: {
          status: 'Cancelled',
          cancelledAt: new Date(),
          cancelledBy: userId,
          cancellationReason
        }
      });

      await tx.sampleRegistrationItem.updateMany({
        where: { registrationId: id },
        data: {
          status: 'Cancelled',
          isCancelled: true,
          cancelledAt: new Date(),
          cancelledBy: userId,
          cancellationReason
        }
      });

      return r;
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
        action: 'CANCEL_REGISTRATION',
        module: 'SAMPLE_REGISTRATION',
        entityName: 'SampleRegistration',
        recordId: id,
        newValues: JSON.stringify({ details: `Cancelled sample registration batch ${reg.registrationNumber}. Reason: ${cancellationReason}` }),
        ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1'
      }
    });

    return apiSuccess(cancelledReg, `Sample registration ${reg.registrationNumber} was cancelled successfully`);
  } catch (error: any) {
    return apiError('Failed to cancel sample registration batch', [{ message: error.message }]);
  }
}

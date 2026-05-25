// MECL LIMS — API Route for Job Allotments (Chemist assignments)
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/utils/apiResponse';
import * as z from 'zod';

const jobAllotmentSchema = z.object({
  registrationId: z.string().min(1, 'Registration ID is required'),
  assignedChemistId: z.string().min(1, 'Chemist ID is required'),
  remarks: z.string().optional().nullable(),
  items: z.array(z.object({
    sampleItemId: z.string().min(1),
    parameterId: z.string().min(1)
  })).min(1, 'At least one sample item parameter pair must be selected')
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';
    const chemistId = searchParams.get('chemistId') || '';
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = (searchParams.get('sortOrder') || 'desc') as 'asc' | 'desc';

    const offset = (page - 1) * limit;

    const where: any = {};

    if (search) {
      where.OR = [
        { jobNumber: { contains: search, mode: 'insensitive' } },
        { registration: { registrationNumber: { contains: search, mode: 'insensitive' } } }
      ];
    }

    if (status) {
      where.status = status;
    }

    if (chemistId) {
      where.assignedChemistId = chemistId;
    }

    const totalRecords = await prisma.jobAllotment.count({ where });

    const jobs = await prisma.jobAllotment.findMany({
      where,
      include: {
        registration: {
          select: { registrationNumber: true, sampleType: { select: { name: true } } }
        },
        chemist: {
          select: { firstName: true, lastName: true, employeeCode: true }
        },
        _count: { select: { items: true } }
      },
      orderBy: {
        [sortBy]: sortOrder
      },
      skip: offset,
      take: limit
    });

    const totalPages = Math.ceil(totalRecords / limit) || 1;

    return apiSuccess(jobs, 'Job allotments fetched successfully', {
      page,
      limit,
      totalRecords,
      totalPages
    });
  } catch (error: any) {
    return apiError('Failed to fetch job allotments directory', [{ message: error.message }]);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = jobAllotmentSchema.safeParse(body);

    if (!result.success) {
      const errorDetail = result.error.issues.map(err => ({
        field: String(err.path[0]),
        message: err.message
      }));
      return apiError('Validation failed', errorDetail, 400);
    }

    const { registrationId, assignedChemistId, remarks, items } = result.data;
    const userId = request.headers.get('x-user-id') || 'SYSTEM';

    // Generate unique sequential Job Code: JOB-YYYYMMDD-NNNNN
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, ''); // YYYYMMDD
    const lastJob = await prisma.jobAllotment.findFirst({
      where: {
        jobNumber: {
          startsWith: `JOB-${dateStr}-`
        }
      },
      orderBy: { jobNumber: 'desc' }
    });

    let nextJobNum = 1;
    if (lastJob) {
      const match = lastJob.jobNumber.match(/JOB-\d+-(\d+)/);
      if (match) {
        nextJobNum = parseInt(match[1]) + 1;
      }
    }
    const jobNumber = `JOB-${dateStr}-${String(nextJobNum).padStart(5, '0')}`;

    // Execute job allotment inside transaction to guarantee integrity
    const newJob = await prisma.$transaction(async (tx) => {
      // 1. Create main job allotment
      const job = await tx.jobAllotment.create({
        data: {
          jobNumber,
          registrationId,
          assignedChemistId,
          allotmentDate: new Date(),
          status: 'Allotted',
          remarks,
          createdBy: userId
        }
      });

      // 2. Map items and prepare parameters list for worksheets mapping
      const parameterToItemsMap = new Map<string, Array<{ sampleItemId: string, jobItemId: string }>>();

      for (const item of items) {
        // Create job item mapping
        const jobItem = await tx.jobAllotmentItem.create({
          data: {
            jobAllotmentId: job.id,
            sampleItemId: item.sampleItemId,
            parameterId: item.parameterId,
            status: 'Pending'
          }
        });

        // Group samples under distinct parameters to initialize worksheets
        if (!parameterToItemsMap.has(item.parameterId)) {
          parameterToItemsMap.set(item.parameterId, []);
        }
        parameterToItemsMap.get(item.parameterId)!.push({
          sampleItemId: item.sampleItemId,
          jobItemId: jobItem.id
        });
      }

      // 3. Auto-initialize Worksheet and WorksheetResult records for the chemist
      for (const [parameterId, itemPairs] of parameterToItemsMap.entries()) {
        // Fetch parameter details to copy unitOfMeasurement and testMethod
        const parameter = await tx.parameter.findUnique({
          where: { id: parameterId }
        });
        if (!parameter) continue;

        // Create Worksheet
        const worksheet = await tx.worksheet.create({
          data: {
            jobAllotmentId: job.id,
            parameterId,
            testMethodId: parameter.testMethodId,
            detectionLimit: parameter.defaultDetectionLimit,
            status: 'Draft',
            createdBy: userId
          }
        });

        // Create WorksheetResult entries
        for (const pair of itemPairs) {
          await tx.worksheetResult.create({
            data: {
              worksheetId: worksheet.id,
              sampleItemId: pair.sampleItemId,
              jobAllotmentItemId: pair.jobItemId,
              unitId: parameter.unitOfMeasurementId,
              detectionLimit: parameter.defaultDetectionLimit,
              isBdl: false,
              status: 'Pending'
            }
          });
        }
      }

      // 4. Update the sample registration status to 'JobAllotted'
      await tx.sampleRegistration.update({
        where: { id: registrationId },
        data: { status: 'JobAllotted' }
      });

      return job;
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
        action: 'ALLOT_JOB',
        module: 'JOB_ALLOTMENT',
        entityName: 'JobAllotment',
        recordId: newJob.id,
        newValues: JSON.stringify({ details: `Allotted assay jobs for ${jobNumber} to chemist. Total items: ${items.length}` }),
        ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1'
      }
    });

    return apiSuccess(newJob, 'Assay jobs allotted and chemist worksheets initialized successfully', undefined, 201);
  } catch (error: any) {
    return apiError('Failed to allot assay jobs', [{ message: error.message }]);
  }
}

// MECL LIMS — API Route for Sample Registrations (Intake batches)
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/utils/apiResponse';
import * as z from 'zod';

const sampleRegistrationSchema = z.object({
  registrationType: z.enum(['Routine', 'NonRoutine']),
  customerId: z.string().optional().nullable(),
  customerNameManual: z.string().optional().nullable(),
  customerAddressId: z.string().optional().nullable(),
  customerContactId: z.string().optional().nullable(),
  sampleTypeId: z.string().min(1, 'Sample type is required'),
  areaId: z.string().min(1, 'Exploration area is required'),
  projectId: z.string().optional().nullable(),
  projectNameManual: z.string().optional().nullable(),
  numberOfSamples: z.number().int().min(1, 'At least 1 sample is required'),
  dateOfReceipt: z.string().min(1, 'Receipt date is required'),
  sampleConditionId: z.string().min(1, 'Receiving condition is required'),
  remarks: z.string().optional().nullable(),
  parameterIds: z.array(z.string()).min(1, 'At least one parameter must be selected for chemical assaying')
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';
    const registrationType = searchParams.get('registrationType') || '';
    const sampleTypeId = searchParams.get('sampleTypeId') || '';
    const areaId = searchParams.get('areaId') || '';
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = (searchParams.get('sortOrder') || 'desc') as 'asc' | 'desc';

    const offset = (page - 1) * limit;

    const where: any = {
      isDeleted: false
    };

    if (search) {
      where.OR = [
        { registrationNumber: { contains: search, mode: 'insensitive' } },
        { customer: { name: { contains: search, mode: 'insensitive' } } },
        { customerNameManual: { contains: search, mode: 'insensitive' } }
      ];
    }

    if (status) {
      where.status = status;
    }

    if (registrationType) {
      where.registrationType = registrationType;
    }

    if (sampleTypeId) {
      where.sampleTypeId = sampleTypeId;
    }

    if (areaId) {
      where.areaId = areaId;
    }

    const totalRecords = await prisma.sampleRegistration.count({ where });

    const registrations = await prisma.sampleRegistration.findMany({
      where,
      include: {
        customer: { select: { name: true, customerCode: true } },
        sampleType: { select: { name: true, code: true } },
        area: { select: { name: true, code: true } },
        project: { select: { name: true, code: true } },
        condition: { select: { name: true } },
        _count: { select: { items: true } }
      },
      orderBy: {
        [sortBy]: sortOrder
      },
      skip: offset,
      take: limit
    });

    const totalPages = Math.ceil(totalRecords / limit) || 1;

    return apiSuccess(registrations, 'Sample registrations fetched successfully', {
      page,
      limit,
      totalRecords,
      totalPages
    });
  } catch (error: any) {
    return apiError('Failed to fetch sample registrations directory', [{ message: error.message }]);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = sampleRegistrationSchema.safeParse(body);

    if (!result.success) {
      const errorDetail = result.error.issues.map(err => ({
        field: String(err.path[0]),
        message: err.message
      }));
      return apiError('Validation failed', errorDetail, 400);
    }

    const data = result.data;
    const currentYear = new Date(data.dateOfReceipt).getFullYear() || new Date().getFullYear();

    // Generate Sequential Registration Number: MECL/LAB/YYYY/NNNNN
    const lastReg = await prisma.sampleRegistration.findFirst({
      where: {
        registrationNumber: {
          contains: `/LAB/${currentYear}/`
        }
      },
      orderBy: { registrationNumber: 'desc' }
    });

    let nextRegNum = 1;
    if (lastReg) {
      const match = lastReg.registrationNumber.match(/\/LAB\/\d+\/(\d+)/);
      if (match) {
        nextRegNum = parseInt(match[1]) + 1;
      }
    }
    const registrationNumber = `MECL/LAB/${currentYear}/${String(nextRegNum).padStart(5, '0')}`;

    // Get sequential USC seed for today
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, ''); // YYYYMMDD
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const itemsCreatedToday = await prisma.sampleRegistrationItem.count({
      where: {
        createdAt: {
          gte: startOfDay,
          lte: endOfDay
        }
      }
    });

    const userId = request.headers.get('x-user-id') || 'SYSTEM';

    // Execute creating LIMS intake in single transactional sequence
    const newRegistration = await prisma.$transaction(async (tx) => {
      // 1. Create main registration record
      const reg = await tx.sampleRegistration.create({
        data: {
          registrationNumber,
          registrationType: data.registrationType,
          customerId: data.customerId,
          customerNameManual: data.customerNameManual,
          customerAddressId: data.customerAddressId,
          customerContactId: data.customerContactId,
          sampleTypeId: data.sampleTypeId,
          areaId: data.areaId,
          projectId: data.projectId,
          projectNameManual: data.projectNameManual,
          numberOfSamples: data.numberOfSamples,
          dateOfReceipt: new Date(data.dateOfReceipt),
          sampleConditionId: data.sampleConditionId,
          remarks: data.remarks,
          status: 'Registered',
          createdBy: userId
        }
      });

      // 2. Map items and parameters
      for (let idx = 0; idx < data.numberOfSamples; idx++) {
        const serialNumber = idx + 1;
        // Compile Unique Sample Code (USC)
        const usc = `USC-${dateStr}-${String(itemsCreatedToday + serialNumber).padStart(5, '0')}`;

        // Create sample item record
        const sampleItem = await tx.sampleRegistrationItem.create({
          data: {
            registrationId: reg.id,
            usc,
            serialNumber,
            status: 'Registered'
          }
        });

        // Link selected test parameters to this sample item
        for (const parameterId of data.parameterIds) {
          await tx.sampleRegistrationParameter.create({
            data: {
              sampleItemId: sampleItem.id,
              parameterId,
              isAdditional: false
            }
          });
        }

        // Auto-create QR sticker placeholder records
        await tx.sampleQrCode.create({
          data: {
            sampleItemId: sampleItem.id,
            qrData: usc,
            qrImagePath: `/qr-stickers/${usc}.png`
          }
        });
      }

      return reg;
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
        action: 'CREATE_REGISTRATION',
        module: 'SAMPLE_REGISTRATION',
        entityName: 'SampleRegistration',
        recordId: newRegistration.id,
        newValues: JSON.stringify({ details: `Registered sample batch ${registrationNumber} with ${data.numberOfSamples} samples.` }),
        ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1'
      }
    });

    return apiSuccess(newRegistration, 'Sample registration completed successfully', undefined, 201);
  } catch (error: any) {
    return apiError('Failed to register core samples batch', [{ message: error.message }]);
  }
}

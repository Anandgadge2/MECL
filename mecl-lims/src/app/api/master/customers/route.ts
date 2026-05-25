// MECL LIMS — API Route for Customer Directories (Corporate Sponsors & Clients)
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/utils/apiResponse';
import * as z from 'zod';

const customerCreateSchema = z.object({
  name: z.string().min(1, 'Customer name is required'),
  email: z.string().email('Invalid email address').optional().nullable(),
  phone: z.string().optional().nullable(),
  gstNumber: z.string().optional().nullable(),
  panNumber: z.string().optional().nullable(),
  website: z.string().optional().nullable()
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const all = searchParams.get('all') === 'true';
    const search = searchParams.get('search') || '';

    const where: any = {
      isDeleted: false,
      isActive: true
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { customerCode: { contains: search, mode: 'insensitive' } }
      ];
    }

    if (all) {
      const customers = await prisma.customer.findMany({
        where,
        select: { id: true, customerCode: true, name: true },
        orderBy: { name: 'asc' }
      });
      return apiSuccess(customers, 'Dropdown customers fetched successfully');
    }

    const customers = await prisma.customer.findMany({
      where,
      orderBy: { name: 'asc' }
    });

    return apiSuccess(customers, 'Customers master data fetched successfully');
  } catch (error: any) {
    return apiError('Failed to fetch customers master data', [{ message: error.message }]);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const result = customerCreateSchema.safeParse(body);
    if (!result.success) {
      const errorDetail = result.error.issues.map(err => ({
        field: String(err.path[0]),
        message: err.message
      }));
      return apiError('Validation failed', errorDetail, 400);
    }

    const { name, email, phone, gstNumber, panNumber, website } = result.data;

    // Check unique email if provided
    if (email) {
      const emailExists = await prisma.customer.findFirst({
        where: { email, isDeleted: false }
      });
      if (emailExists) {
        return apiError('Customer email conflict', [{ message: 'This email is already linked to an active customer profile.' }], 409);
      }
    }

    // Auto-generate customerCode
    const lastCustomer = await prisma.customer.findFirst({
      orderBy: { customerCode: 'desc' },
      where: { customerCode: { startsWith: 'CUST' } }
    });

    let nextNum = 1;
    if (lastCustomer) {
      const match = lastCustomer.customerCode.match(/CUST-?(\d+)/);
      if (match) {
        nextNum = parseInt(match[1]) + 1;
      }
    }
    const customerCode = `CUST-${String(nextNum).padStart(3, '0')}`;

    // Create record
    const newCustomer = await prisma.customer.create({
      data: {
        customerCode,
        name,
        email,
        phone,
        gstNumber,
        panNumber,
        website,
        isActive: true
      }
    });

    return apiSuccess(newCustomer, 'Customer directory profile registered successfully', undefined, 201);
  } catch (error: any) {
    return apiError('Failed to register customer directory details', [{ message: error.message }]);
  }
}

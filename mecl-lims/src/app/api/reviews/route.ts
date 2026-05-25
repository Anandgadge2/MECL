// MECL LIMS — API Route for Listing Review Requests
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/utils/apiResponse';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search') || '';

    const offset = (page - 1) * limit;

    const where: any = {
      status: 'Pending'
    };

    if (search) {
      where.OR = [
        { worksheet: { jobAllotment: { jobNumber: { contains: search, mode: 'insensitive' } } } },
        { worksheet: { parameter: { code: { contains: search, mode: 'insensitive' } } } }
      ];
    }

    const totalRecords = await prisma.reviewRequest.count({ where });

    const reviews = await prisma.reviewRequest.findMany({
      where,
      include: {
        worksheet: {
          include: {
            jobAllotment: {
              select: { 
                jobNumber: true, 
                chemist: { select: { firstName: true, lastName: true, employeeCode: true } } 
              }
            },
            parameter: {
              select: { code: true, name: true, unit: { select: { symbol: true } } }
            },
            testMethod: { select: { code: true } },
            _count: { select: { results: true } }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      skip: offset,
      take: limit
    });

    const totalPages = Math.ceil(totalRecords / limit) || 1;

    return apiSuccess(reviews, 'Pending review requests fetched successfully', {
      page,
      limit,
      totalRecords,
      totalPages
    });
  } catch (error: any) {
    return apiError('Failed to fetch review queue', [{ message: error.message }]);
  }
}

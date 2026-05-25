// MECL LIMS — Unified API Response Helpers (Next.js Compliant)
import { NextResponse } from 'next/server';

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiResponseEnvelope<T = any> {
  success: boolean;
  message: string;
  data: T | null;
  errors: ApiErrorDetail[];
  meta?: {
    page?: number;
    limit?: number;
    totalRecords?: number;
    totalPages?: number;
  };
}

/**
 * Returns a standardized JSON success response.
 */
export function apiSuccess<T = any>(
  data: T,
  message = 'Operation completed successfully',
  meta?: ApiResponseEnvelope['meta'],
  status = 200
) {
  const response: ApiResponseEnvelope<T> = {
    success: true,
    message,
    data,
    errors: [],
    meta,
  };
  return NextResponse.json(response, { status });
}

/**
 * Returns a standardized JSON error response.
 */
export function apiError(
  message = 'An error occurred',
  errors: ApiErrorDetail[] = [],
  status = 400
) {
  const response: ApiResponseEnvelope = {
    success: false,
    message,
    data: null,
    errors: errors.length > 0 ? errors : [{ message }],
  };
  return NextResponse.json(response, { status });
}

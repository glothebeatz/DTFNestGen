import { Request } from 'express';
import { PaginationOptions } from '../types/database';

export interface ParsedPaginationQuery {
  page: number;
  limit: number;
  offset: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

export function parsePaginationQuery(req: Request): PaginationOptions | undefined {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100); // Max 100 items per page

  // If no pagination requested, return undefined
  if (!req.query.page && !req.query.limit) {
    return undefined;
  }

  const offset = (page - 1) * limit;

  return {
    page,
    limit,
    offset
  };
}

export function validatePaginationParams(page: number, limit: number): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (page < 1) {
    errors.push('Page must be greater than 0');
  }

  if (limit < 1) {
    errors.push('Limit must be greater than 0');
  }

  if (limit > 100) {
    errors.push('Limit cannot exceed 100 items');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

export function parseSortQuery(req: Request): { sort?: string; order?: 'asc' | 'desc' } {
  const sort = req.query.sort as string;
  const order = (req.query.order as string)?.toLowerCase() === 'desc' ? 'desc' : 'asc';

  return { sort, order };
}

export function parseSearchQuery(req: Request): string | undefined {
  return req.query.search as string || undefined;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export function createPaginationMeta(
  page: number,
  limit: number,
  total: number
): PaginationMeta {
  const totalPages = Math.ceil(total / limit);

  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1
  };
}
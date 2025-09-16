import { Request, Response, NextFunction } from 'express';
import { User } from '@shared/schema';

// Session interface for type safety
export interface SessionData {
  userId?: string;
  destroy(callback: (err: any) => void): void;
}

// Extend Express Request interface to include user and session
declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
    interface SessionData {
      userId?: string;
    }
  }
}

// Authenticated request type
export interface AuthenticatedRequest extends Request {
  user: User;
}

// Express middleware types
export type AsyncMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<void | Response>;

export type AuthMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<void | Response>;

// API Response types
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

// Query parameters interface
export interface PaginationQuery {
  page?: string;
  limit?: string;
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface FilterQuery extends PaginationQuery {
  search?: string;
  category?: string;
  status?: string;
  tags?: string;
}

// File upload types
export interface FileUploadRequest extends Request {
  file?: Express.Multer.File;
  files?: Express.Multer.File[];
}

// JWT Payload interface
export interface JWTPayload {
  userId: string;
  iat?: number;
  exp?: number;
}

// Database error types
export interface DatabaseError extends Error {
  code?: string;
  constraint?: string;
  detail?: string;
  table?: string;
}
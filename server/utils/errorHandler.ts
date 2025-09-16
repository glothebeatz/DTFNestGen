import { Response } from 'express';
import { ZodError } from 'zod';

export interface StandardErrorResponse {
  success: false;
  message: string;
  code: string;
  timestamp: string;
  errors?: any[];
  metadata?: Record<string, any>;
}

export interface StandardSuccessResponse<T = any> {
  success: true;
  data: T;
  message?: string;
  timestamp: string;
  metadata?: Record<string, any>;
}

export type StandardResponse<T = any> = StandardErrorResponse | StandardSuccessResponse<T>;

export class ErrorHandler {
  static sendError(
    res: Response,
    message: string,
    code: string,
    statusCode: number = 500,
    errors?: any[],
    metadata?: Record<string, any>
  ): Response {
    const errorResponse: StandardErrorResponse = {
      success: false,
      message,
      code,
      timestamp: new Date().toISOString(),
      ...(errors && { errors }),
      ...(metadata && { metadata })
    };

    return res.status(statusCode).json(errorResponse);
  }

  static sendSuccess<T>(
    res: Response,
    data: T,
    message?: string,
    statusCode: number = 200,
    metadata?: Record<string, any>
  ): Response {
    const successResponse: StandardSuccessResponse<T> = {
      success: true,
      data,
      timestamp: new Date().toISOString(),
      ...(message && { message }),
      ...(metadata && { metadata })
    };

    return res.status(statusCode).json(successResponse);
  }

  static handleZodError(res: Response, error: ZodError): Response {
    const formattedErrors = error.errors.map(err => ({
      field: err.path.join('.'),
      message: err.message,
      code: err.code,
      received: 'received' in err ? err.received : undefined
    }));

    return this.sendError(
      res,
      'Validation failed',
      'VALIDATION_ERROR',
      400,
      formattedErrors
    );
  }

  static handleDatabaseError(res: Response, error: any): Response {
    console.error('Database error:', error);

    // Handle common database errors
    if (error.code === '23505') { // Unique constraint violation
      return this.sendError(
        res,
        'Resource already exists',
        'DUPLICATE_RESOURCE',
        409
      );
    }

    if (error.code === '23503') { // Foreign key constraint violation
      return this.sendError(
        res,
        'Referenced resource not found',
        'INVALID_REFERENCE',
        400
      );
    }

    if (error.code === '23514') { // Check constraint violation
      return this.sendError(
        res,
        'Invalid data provided',
        'CONSTRAINT_VIOLATION',
        400
      );
    }

    // Generic database error
    return this.sendError(
      res,
      'Database operation failed',
      'DATABASE_ERROR',
      500,
      undefined,
      process.env.NODE_ENV === 'development' ? { error: error.message } : undefined
    );
  }

  static handleAuthError(res: Response, message: string = 'Authentication required'): Response {
    return this.sendError(res, message, 'AUTH_ERROR', 401);
  }

  static handleNotFound(res: Response, resource: string = 'Resource'): Response {
    return this.sendError(
      res,
      `${resource} not found`,
      'NOT_FOUND',
      404
    );
  }

  static handleForbidden(res: Response, message: string = 'Access denied'): Response {
    return this.sendError(res, message, 'FORBIDDEN', 403);
  }

  static handleFileError(res: Response, error: any): Response {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return this.sendError(
        res,
        'File too large',
        'FILE_TOO_LARGE',
        413,
        undefined,
        { maxSize: error.limit }
      );
    }

    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return this.sendError(
        res,
        'Unexpected file field',
        'UNEXPECTED_FILE',
        400
      );
    }

    if (error.message && error.message.includes('Invalid file type')) {
      return this.sendError(
        res,
        error.message,
        'INVALID_FILE_TYPE',
        400
      );
    }

    return this.sendError(
      res,
      'File processing failed',
      'FILE_ERROR',
      500,
      undefined,
      process.env.NODE_ENV === 'development' ? { error: error.message } : undefined
    );
  }

  static handleGenericError(res: Response, error: any, defaultMessage: string = 'Internal server error'): Response {
    console.error('Unhandled error:', error);

    if (error instanceof ZodError) {
      return this.handleZodError(res, error);
    }

    // Database-like errors
    if (error.code && typeof error.code === 'string') {
      return this.handleDatabaseError(res, error);
    }

    // Generic error
    return this.sendError(
      res,
      defaultMessage,
      'INTERNAL_ERROR',
      500,
      undefined,
      process.env.NODE_ENV === 'development' ? { error: error.message, stack: error.stack } : undefined
    );
  }
}

// Common error codes
export const ErrorCodes = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  AUTH_ERROR: 'AUTH_ERROR',
  NOT_FOUND: 'NOT_FOUND',
  FORBIDDEN: 'FORBIDDEN',
  DATABASE_ERROR: 'DATABASE_ERROR',
  FILE_ERROR: 'FILE_ERROR',
  DUPLICATE_RESOURCE: 'DUPLICATE_RESOURCE',
  INVALID_REFERENCE: 'INVALID_REFERENCE',
  CONSTRAINT_VIOLATION: 'CONSTRAINT_VIOLATION',
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  INVALID_FILE_TYPE: 'INVALID_FILE_TYPE',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = typeof ErrorCodes[keyof typeof ErrorCodes];
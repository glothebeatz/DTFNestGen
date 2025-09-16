import { PgTable } from 'drizzle-orm/pg-core';

// Generic table type for Drizzle ORM tables
export type DatabaseTable = PgTable<any>;

// Generic database result types
export interface DatabaseResult<T> {
  rows: T[];
  rowCount: number;
}

// Table-specific types for better type safety
export interface UserTable extends DatabaseTable {
  id: any;
  email: any;
  password: any;
  // Add other fields as needed
}

export interface ProjectTable extends DatabaseTable {
  id: any;
  name: any;
  canvasWidth: any;
  canvasHeight: any;
  // Add other fields as needed
}

export interface DesignTable extends DatabaseTable {
  id: any;
  projectId: any;
  name: any;
  filename: any;
  // Add other fields as needed
}

// Generic CRUD operations interface
export interface CRUDOperations<TInsert, TSelect> {
  create(data: TInsert): Promise<TSelect>;
  getById(id: string): Promise<TSelect | undefined>;
  update(id: string, data: Partial<TSelect>): Promise<TSelect | undefined>;
  delete(id: string): Promise<boolean>;
  getAll(): Promise<TSelect[]>;
}

// Pagination interface
export interface PaginationOptions {
  page: number;
  limit: number;
  offset: number;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Query builder helper types
export type WhereCondition = any; // This would ideally be properly typed based on Drizzle's types
export type OrderByCondition = any;

// Database transaction interface
export interface DatabaseTransaction {
  rollback(): Promise<void>;
  commit(): Promise<void>;
}
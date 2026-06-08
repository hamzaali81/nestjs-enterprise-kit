/**
 * Generic Repository Interface
 *
 * WHY: Abstracts data persistence from domain logic (Repository Pattern).
 * Allows swapping TypeORM, Prisma, or Mongoose without touching business logic.
 *
 * TRADEOFF: Slight overhead from abstraction layer, but decouples domain
 * from infrastructure — essential for testability and database migration.
 */
import { IPaginationOptions, IPaginatedResult } from './response.interface';

export interface IRepository<T> {
  findById(id: string): Promise<T | null>;
  findOne(conditions: Partial<T>): Promise<T | null>;
  findAll(options?: IPaginationOptions): Promise<IPaginatedResult<T>>;
  findByConditions(conditions: Partial<T>, options?: IPaginationOptions): Promise<IPaginatedResult<T>>;
  create(data: Partial<T>): Promise<T>;
  update(id: string, data: Partial<T>): Promise<T>;
  delete(id: string): Promise<void>;
  softDelete(id: string): Promise<void>;
  count(conditions?: Partial<T>): Promise<number>;
  exists(conditions: Partial<T>): Promise<boolean>;
}

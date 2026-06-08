/**
 * Base TypeORM Repository
 *
 * WHY: Implements the generic IRepository interface with TypeORM.
 * Provides pagination, soft-delete, and common query patterns out of the box.
 *
 * TRADEOFF: TypeORM's QueryBuilder is used for complex queries. For simpler
 * use cases, Prisma might be more ergonomic. The abstraction layer allows switching.
 */
import {
  Repository,
  DeepPartial,
  FindOptionsWhere,
  ObjectLiteral,
} from 'typeorm';
import { IRepository } from '../../../../shared/interfaces/repository.interface';
import { IPaginationOptions, IPaginatedResult } from '../../../../shared/interfaces/response.interface';
import { buildPaginationMeta } from '../../../../shared/utils/pagination.util';

export abstract class BaseTypeOrmRepository<T extends ObjectLiteral>
  implements IRepository<T>
{
  constructor(protected readonly repository: Repository<T>) {}

  async findById(id: string): Promise<T | null> {
    return this.repository.findOne({ where: { id } as any });
  }

  async findOne(conditions: Partial<T>): Promise<T | null> {
    return this.repository.findOne({ where: conditions as FindOptionsWhere<T> });
  }

  async findAll(options?: IPaginationOptions): Promise<IPaginatedResult<T>> {
    const page = options?.page || 1;
    const limit = options?.limit || 20;
    const sortBy = options?.sortBy || 'createdAt';
    const sortOrder = options?.sortOrder || 'DESC';

    const [data, total] = await this.repository.findAndCount({
      skip: (page - 1) * limit,
      take: limit,
      order: { [sortBy]: sortOrder } as any,
    });

    return { data, meta: buildPaginationMeta(total, { page, limit }) };
  }

  async findByConditions(
    conditions: Partial<T>,
    options?: IPaginationOptions,
  ): Promise<IPaginatedResult<T>> {
    const page = options?.page || 1;
    const limit = options?.limit || 20;
    const sortBy = options?.sortBy || 'createdAt';
    const sortOrder = options?.sortOrder || 'DESC';

    const [data, total] = await this.repository.findAndCount({
      where: conditions as FindOptionsWhere<T>,
      skip: (page - 1) * limit,
      take: limit,
      order: { [sortBy]: sortOrder } as any,
    });

    return { data, meta: buildPaginationMeta(total, { page, limit }) };
  }

  async create(data: Partial<T>): Promise<T> {
    const entity = this.repository.create(data as DeepPartial<T>);
    return this.repository.save(entity);
  }

  async update(id: string, data: Partial<T>): Promise<T> {
    await this.repository.update(id, data as any);
    return this.findById(id) as Promise<T>;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async softDelete(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }

  async count(conditions?: Partial<T>): Promise<number> {
    return this.repository.count({
      where: conditions as FindOptionsWhere<T>,
    });
  }

  async exists(conditions: Partial<T>): Promise<boolean> {
    const count = await this.count(conditions);
    return count > 0;
  }
}

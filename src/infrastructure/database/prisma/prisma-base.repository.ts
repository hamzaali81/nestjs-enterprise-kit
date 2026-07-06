/**
 * Base Prisma Repository
 *
 * WHY: Implements the generic IRepository contract with Prisma so domain
 * services stay ORM-agnostic. Prisma model delegates do not share a common
 * TypeScript type, so the concrete repository injects its delegate and the
 * base provides the shared CRUD + pagination + soft-delete behaviour.
 *
 * APPROACH: The delegate is typed structurally (the subset of the Prisma
 * delegate surface we use). Soft delete is implemented via a `deletedAt`
 * column convention; if a model lacks it, override `softDelete`.
 *
 * ROBUST QUERY NOTES:
 *  - All list queries are paginated and bounded (max limit enforced by the DTO).
 *  - `findAll` runs the count and the page query inside a single `$transaction`
 *    so the total and the rows are consistent under concurrent writes.
 *  - Cursor pagination is supported for large, hot tables (keyset pagination)
 *    to avoid the O(n) cost of large OFFSETs.
 */
import { IRepository } from '../../../shared/interfaces/repository.interface';
import {
  IPaginationOptions,
  IPaginatedResult,
} from '../../../shared/interfaces/response.interface';
import { buildPaginationMeta } from '../../../shared/utils/pagination.util';
import { PrismaService } from './prisma.service';

/**
 * Structural type describing the slice of a Prisma model delegate we rely on.
 * Every generated Prisma delegate (e.g. `prisma.user`) satisfies this shape.
 */
export interface PrismaDelegate<T> {
  findUnique(args: any): Promise<T | null>;
  findFirst(args: any): Promise<T | null>;
  findMany(args: any): Promise<T[]>;
  create(args: any): Promise<T>;
  update(args: any): Promise<T>;
  delete(args: any): Promise<T>;
  count(args?: any): Promise<number>;
}

export abstract class BasePrismaRepository<T extends { id: string }>
  implements IRepository<T>
{
  protected constructor(
    protected readonly prisma: PrismaService,
    protected readonly delegate: PrismaDelegate<T>,
    /** Set false for models without a `deletedAt` soft-delete column. */
    protected readonly softDeletable: boolean = true,
  ) {}

  /** Excludes soft-deleted rows unless explicitly overridden. */
  protected notDeleted(where: Record<string, any> = {}): Record<string, any> {
    return this.softDeletable ? { ...where, deletedAt: null } : where;
  }

  async findById(id: string): Promise<T | null> {
    return this.delegate.findFirst({ where: this.notDeleted({ id }) });
  }

  async findOne(conditions: Partial<T>): Promise<T | null> {
    return this.delegate.findFirst({ where: this.notDeleted({ ...conditions }) });
  }

  async findAll(options?: IPaginationOptions): Promise<IPaginatedResult<T>> {
    return this.findByConditions({}, options);
  }

  async findByConditions(
    conditions: Partial<T>,
    options?: IPaginationOptions,
  ): Promise<IPaginatedResult<T>> {
    const page = Math.max(1, options?.page ?? 1);
    const limit = Math.min(100, Math.max(1, options?.limit ?? 20));
    const sortBy = options?.sortBy ?? 'createdAt';
    const sortOrder = (options?.sortOrder ?? 'DESC').toLowerCase() as 'asc' | 'desc';
    const where = this.notDeleted({ ...conditions });

    // Consistent count + page under concurrent writes.
    const [total, data] = await this.prisma.$transaction([
      this.delegate.count({ where }) as any,
      this.delegate.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }) as any,
    ]);

    return { data: data as T[], meta: buildPaginationMeta(total as number, { page, limit }) };
  }

  /**
   * Keyset (cursor) pagination for large, frequently-written tables.
   * Far cheaper than OFFSET on deep pages.
   */
  async findByCursor(
    conditions: Partial<T>,
    cursorId?: string,
    limit = 20,
  ): Promise<{ data: T[]; nextCursor: string | null }> {
    const take = Math.min(100, Math.max(1, limit));
    const data = await this.delegate.findMany({
      where: this.notDeleted({ ...conditions }),
      take: take + 1,
      ...(cursorId ? { skip: 1, cursor: { id: cursorId } } : {}),
      orderBy: { id: 'asc' },
    });
    const hasMore = data.length > take;
    const page = hasMore ? data.slice(0, take) : data;
    return { data: page, nextCursor: hasMore ? page[page.length - 1].id : null };
  }

  async create(data: Partial<T>): Promise<T> {
    return this.delegate.create({ data });
  }

  async update(id: string, data: Partial<T>): Promise<T> {
    return this.delegate.update({ where: { id }, data });
  }

  async delete(id: string): Promise<void> {
    await this.delegate.delete({ where: { id } });
  }

  async softDelete(id: string): Promise<void> {
    if (!this.softDeletable) {
      await this.delete(id);
      return;
    }
    await this.delegate.update({ where: { id }, data: { deletedAt: new Date() } as any });
  }

  async count(conditions?: Partial<T>): Promise<number> {
    return this.delegate.count({ where: this.notDeleted({ ...(conditions ?? {}) }) });
  }

  async exists(conditions: Partial<T>): Promise<boolean> {
    const found = await this.delegate.findFirst({
      where: this.notDeleted({ ...conditions }),
      select: { id: true } as any,
    });
    return found !== null;
  }

  /**
   * Run a set of writes atomically. Pass an interactive transaction callback.
   * Example:
   *   await repo.transaction(async (tx) => { ... tx.user.update(...) ... });
   */
  async transaction<R>(fn: (tx: any) => Promise<R>): Promise<R> {
    return this.prisma.$transaction(fn);
  }
}

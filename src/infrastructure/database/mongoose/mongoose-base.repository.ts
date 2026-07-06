/**
 * Base Mongoose Repository (ODM)
 *
 * WHY: Gives document-oriented models the same IRepository contract as the
 * SQL (TypeORM/Prisma) repositories, so a domain service can be backed by
 * MongoDB without changing its call sites. This is what makes the kit
 * "use any database".
 *
 * APPROACH: Wraps a Mongoose `Model`. Uses `.lean()` reads for performance
 * (returns plain objects, not hydrated documents), enforces bounded pagination,
 * and maps Mongo's `_id` to the `id` contract used across the codebase.
 *
 * ROBUST QUERY NOTES:
 *  - Reads are lean + projection-friendly to minimise hydration cost.
 *  - Writes that must be atomic across documents use `withTransaction`
 *    (requires a replica set / Mongo 4.0+).
 *  - Soft delete via a `deletedAt` field, filtered out of every read.
 */
import { Model, FilterQuery, ClientSession } from 'mongoose';
import { IRepository } from '../../../shared/interfaces/repository.interface';
import {
  IPaginationOptions,
  IPaginatedResult,
} from '../../../shared/interfaces/response.interface';
import { buildPaginationMeta } from '../../../shared/utils/pagination.util';

export abstract class BaseMongooseRepository<T> implements IRepository<T> {
  protected constructor(
    protected readonly model: Model<any>,
    protected readonly softDeletable: boolean = true,
  ) {}

  protected notDeleted(filter: FilterQuery<any> = {}): FilterQuery<any> {
    return this.softDeletable ? { ...filter, deletedAt: null } : filter;
  }

  /** Normalise Mongo documents to the `{ id, ... }` contract. */
  protected map(doc: any): T | null {
    if (!doc) return null;
    const { _id, __v, ...rest } = doc;
    return { id: _id?.toString?.() ?? _id, ...rest } as T;
  }

  async findById(id: string): Promise<T | null> {
    const doc = await this.model.findOne(this.notDeleted({ _id: id })).lean().exec();
    return this.map(doc);
  }

  async findOne(conditions: Partial<T>): Promise<T | null> {
    const doc = await this.model.findOne(this.notDeleted({ ...conditions })).lean().exec();
    return this.map(doc);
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
    const sortOrder = (options?.sortOrder ?? 'DESC') === 'ASC' ? 1 : -1;
    const filter = this.notDeleted({ ...conditions });

    const [docs, total] = await Promise.all([
      this.model
        .find(filter)
        .sort({ [sortBy]: sortOrder })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),
      this.model.countDocuments(filter).exec(),
    ]);

    return {
      data: docs.map((d) => this.map(d)!) as T[],
      meta: buildPaginationMeta(total, { page, limit }),
    };
  }

  async create(data: Partial<T>): Promise<T> {
    const created = await this.model.create(data);
    return this.map(created.toObject())!;
  }

  async update(id: string, data: Partial<T>): Promise<T> {
    const doc = await this.model
      .findByIdAndUpdate(id, { $set: data }, { new: true })
      .lean()
      .exec();
    return this.map(doc)!;
  }

  async delete(id: string): Promise<void> {
    await this.model.deleteOne({ _id: id }).exec();
  }

  async softDelete(id: string): Promise<void> {
    if (!this.softDeletable) {
      await this.delete(id);
      return;
    }
    await this.model.updateOne({ _id: id }, { $set: { deletedAt: new Date() } }).exec();
  }

  async count(conditions?: Partial<T>): Promise<number> {
    return this.model.countDocuments(this.notDeleted({ ...(conditions ?? {}) })).exec();
  }

  async exists(conditions: Partial<T>): Promise<boolean> {
    const doc = await this.model.exists(this.notDeleted({ ...conditions })).exec();
    return doc !== null;
  }

  /**
   * Multi-document ACID transaction (requires a replica set).
   * The callback receives a session that must be passed to each write.
   */
  async withTransaction<R>(fn: (session: ClientSession) => Promise<R>): Promise<R> {
    const session = await this.model.db.startSession();
    try {
      let result!: R;
      await session.withTransaction(async () => {
        result = await fn(session);
      });
      return result;
    } finally {
      await session.endSession();
    }
  }
}

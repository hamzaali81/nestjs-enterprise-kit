/**
 * Unit of Work (TypeORM)
 *
 * WHY: Business operations frequently span multiple repositories/tables
 * (e.g. debit a wallet + write a ledger entry + create a transaction). Those
 * writes must commit or roll back together. The Unit of Work centralises
 * transaction boundaries so services don't hand-roll query runners.
 *
 * APPROACH: Wraps a TypeORM `DataSource`. `execute` opens a query runner,
 * starts a transaction with a configurable isolation level, hands the
 * transactional `EntityManager` to the callback, and guarantees
 * commit-or-rollback + connection release.
 *
 * ISOLATION: Defaults to READ COMMITTED. For money movement use
 * SERIALIZABLE (see PaymentService) to prevent lost updates; couple it with
 * optimistic locking (`@VersionColumn`) on hot rows like Wallet.
 */
import { Injectable, Logger } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';

export type IsolationLevel =
  | 'READ UNCOMMITTED'
  | 'READ COMMITTED'
  | 'REPEATABLE READ'
  | 'SERIALIZABLE';

@Injectable()
export class UnitOfWork {
  private readonly logger = new Logger(UnitOfWork.name);

  constructor(private readonly dataSource: DataSource) {}

  async execute<T>(
    work: (manager: EntityManager) => Promise<T>,
    isolation: IsolationLevel = 'READ COMMITTED',
  ): Promise<T> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction(isolation);

    try {
      const result = await work(queryRunner.manager);
      await queryRunner.commitTransaction();
      return result;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error(
        `Transaction rolled back: ${(error as Error).message}`,
        (error as Error).stack,
      );
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Retry wrapper for serialization failures (Postgres 40001 / deadlocks).
   * Uses exponential backoff. Only retry idempotent units of work.
   */
  async executeWithRetry<T>(
    work: (manager: EntityManager) => Promise<T>,
    isolation: IsolationLevel = 'SERIALIZABLE',
    maxRetries = 3,
  ): Promise<T> {
    let attempt = 0;
    for (;;) {
      try {
        return await this.execute(work, isolation);
      } catch (error) {
        const code = (error as any)?.code;
        const retryable = code === '40001' || code === '40P01';
        if (!retryable || attempt >= maxRetries) throw error;
        attempt += 1;
        const backoff = 2 ** attempt * 25;
        this.logger.warn(`Serialization conflict, retry ${attempt}/${maxRetries} in ${backoff}ms`);
        await new Promise((r) => setTimeout(r, backoff));
      }
    }
  }
}

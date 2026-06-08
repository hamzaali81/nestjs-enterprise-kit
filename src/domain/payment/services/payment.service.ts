/**
 * Payment Service
 *
 * WHY: Orchestrates payment operations across providers.
 * Manages the payment lifecycle: create → process → settle/fail.
 *
 * IDEMPOTENCY: Every payment operation requires an idempotency key.
 * Duplicate requests with the same key return the cached result.
 *
 * RECONCILIATION: Transaction records enable automated reconciliation
 * jobs that compare our ledger against provider records.
 */
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Transaction } from '../entities/transaction.entity';
import { Wallet } from '../entities/wallet.entity';
import { LedgerEntry } from '../entities/ledger-entry.entity';
import { PaymentProviderFactory } from '../factories/payment-provider.factory';
import { PaymentStatus, PaymentProvider } from '../../../shared/enums';
import {
  DomainException,
  EntityNotFoundException,
} from '../../../shared/exceptions/base.exception';
import { RedisService } from '../../../infrastructure/redis/redis.service';

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
    @InjectRepository(Wallet)
    private readonly walletRepo: Repository<Wallet>,
    @InjectRepository(LedgerEntry)
    private readonly ledgerRepo: Repository<LedgerEntry>,
    private readonly providerFactory: PaymentProviderFactory,
    private readonly eventEmitter: EventEmitter2,
    private readonly redis: RedisService,
    private readonly dataSource: DataSource,
  ) {}

  async createPayment(params: {
    userId: string;
    provider: PaymentProvider;
    amount: number;
    currency: string;
    idempotencyKey: string;
    description?: string;
    metadata?: Record<string, any>;
  }): Promise<Transaction> {
    // Idempotency check
    const existingTx = await this.transactionRepo.findOne({
      where: { idempotencyKey: params.idempotencyKey },
    });
    if (existingTx) return existingTx;

    // Acquire distributed lock to prevent race conditions
    const lockAcquired = await this.redis.acquireLock(
      `payment:${params.idempotencyKey}`,
      30000,
    );
    if (!lockAcquired) {
      throw new DomainException('PAYMENT_LOCKED', 'Payment is being processed');
    }

    try {
      const adapter = this.providerFactory.getProvider(params.provider);

      // Create transaction record
      const transaction = await this.transactionRepo.save({
        userId: params.userId,
        provider: params.provider,
        amount: params.amount,
        currency: params.currency,
        idempotencyKey: params.idempotencyKey,
        description: params.description,
        metadata: params.metadata,
        status: PaymentStatus.PROCESSING,
      });

      // Process with provider
      const result = await adapter.createPaymentIntent({
        amount: Math.round(params.amount * 100), // Convert to cents
        currency: params.currency,
        idempotencyKey: params.idempotencyKey,
        description: params.description,
        metadata: { transactionId: transaction.id, ...params.metadata },
      });

      // Update transaction with provider ID
      transaction.providerTransactionId = result.providerId;
      transaction.status =
        result.status === 'succeeded' ? PaymentStatus.COMPLETED : PaymentStatus.PENDING;

      await this.transactionRepo.save(transaction);

      this.eventEmitter.emit('payment.created', {
        transactionId: transaction.id,
        userId: params.userId,
        amount: params.amount,
        provider: params.provider,
      });

      return transaction;
    } finally {
      await this.redis.releaseLock(`payment:${params.idempotencyKey}`);
    }
  }

  async creditWallet(
    userId: string,
    amount: number,
    transactionId: string,
    description?: string,
  ): Promise<void> {
    // Use database transaction for atomicity
    await this.dataSource.transaction(async (manager) => {
      const wallet = await manager.findOne(Wallet, {
        where: { userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!wallet) throw new EntityNotFoundException('Wallet', userId);

      const newBalance = Number(wallet.balance) + amount;
      wallet.balance = newBalance;
      await manager.save(wallet);

      // Create ledger entry
      await manager.save(LedgerEntry, {
        walletId: wallet.id,
        transactionId,
        type: 'credit',
        amount,
        balanceAfter: newBalance,
        description,
      });
    });
  }
}

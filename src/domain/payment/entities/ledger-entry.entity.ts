import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

/**
 * Ledger Entry (Double-Entry Bookkeeping)
 *
 * WHY: Financial audit trail with immutable records.
 * Every financial operation creates a debit and credit entry.
 * Enables reconciliation and regulatory compliance.
 */
@Entity('ledger_entries')
export class LedgerEntry {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  @Index()
  walletId!: string;

  @Column()
  @Index()
  transactionId!: string;

  @Column({ type: 'enum', enum: ['credit', 'debit'] })
  type!: 'credit' | 'debit';

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount!: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  balanceAfter!: number;

  @Column({ nullable: true })
  description?: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn()
  @Index()
  createdAt!: Date;
}

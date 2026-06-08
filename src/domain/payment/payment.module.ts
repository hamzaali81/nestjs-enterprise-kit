import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentController } from './controllers/payment.controller';
import { PaymentService } from './services/payment.service';
import { PaymentProviderFactory } from './factories/payment-provider.factory';
import { StripeAdapter } from './adapters/stripe.adapter';
import { Transaction } from './entities/transaction.entity';
import { Wallet } from './entities/wallet.entity';
import { LedgerEntry } from './entities/ledger-entry.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Transaction, Wallet, LedgerEntry])],
  controllers: [PaymentController],
  providers: [PaymentService, PaymentProviderFactory, StripeAdapter],
  exports: [PaymentService],
})
export class PaymentModule {}

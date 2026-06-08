/**
 * Payment Provider Factory
 *
 * WHY: Creates the appropriate payment adapter based on configuration.
 * Follows the Factory Pattern — centralizes provider instantiation.
 */
import { Injectable } from '@nestjs/common';
import { IPaymentProvider } from '../interfaces/payment-provider.interface';
import { StripeAdapter } from '../adapters/stripe.adapter';
import { PaymentProvider } from '../../../shared/enums';
import { DomainException } from '../../../shared/exceptions/base.exception';

@Injectable()
export class PaymentProviderFactory {
  constructor(private readonly stripeAdapter: StripeAdapter) {}

  getProvider(provider: PaymentProvider): IPaymentProvider {
    switch (provider) {
      case PaymentProvider.STRIPE:
        return this.stripeAdapter;
      // Add more providers here:
      // case PaymentProvider.PAYPAL: return this.paypalAdapter;
      // case PaymentProvider.JAZZCASH: return this.jazzcashAdapter;
      // case PaymentProvider.EASYPAISA: return this.easypaisaAdapter;
      default:
        throw new DomainException('UNSUPPORTED_PROVIDER', `Payment provider ${provider} is not supported`);
    }
  }
}

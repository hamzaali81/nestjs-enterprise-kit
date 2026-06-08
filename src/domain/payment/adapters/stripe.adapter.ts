/**
 * Stripe Payment Adapter
 *
 * WHY: Implements IPaymentProvider for Stripe. Handles payment intents,
 * subscriptions, refunds, and webhook verification.
 *
 * IDEMPOTENCY: Uses Stripe's built-in idempotency key support to prevent
 * duplicate charges from retries or network issues.
 */
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import {
  IPaymentProvider,
  ICreatePaymentParams,
  IPaymentResult,
  IRefundResult,
  IPaymentStatus,
  ICreateSubscriptionParams,
  ISubscriptionResult,
  IWebhookEvent,
} from '../interfaces/payment-provider.interface';
import { ExternalServiceException } from '../../../shared/exceptions/base.exception';

@Injectable()
export class StripeAdapter implements IPaymentProvider {
  readonly name = 'stripe';
  private readonly logger = new Logger(StripeAdapter.name);
  private readonly stripe: Stripe;

  constructor(private readonly config: ConfigService) {
    this.stripe = new Stripe(this.config.get<string>('STRIPE_SECRET_KEY', ''), {
      apiVersion: '2024-04-10',
    });
  }

  async createPaymentIntent(params: ICreatePaymentParams): Promise<IPaymentResult> {
    try {
      const intent = await this.stripe.paymentIntents.create(
        {
          amount: params.amount,
          currency: params.currency,
          customer: params.customerId,
          payment_method: params.paymentMethodId,
          description: params.description,
          metadata: params.metadata,
          confirm: !!params.paymentMethodId,
        },
        { idempotencyKey: params.idempotencyKey },
      );

      return {
        id: intent.id,
        providerId: intent.id,
        status: intent.status,
        amount: intent.amount,
        currency: intent.currency,
      };
    } catch (error) {
      this.logger.error('Stripe payment failed', (error as Error).message);
      throw new ExternalServiceException('Stripe', (error as Error).message);
    }
  }

  async capturePayment(paymentId: string): Promise<IPaymentResult> {
    const intent = await this.stripe.paymentIntents.capture(paymentId);
    return {
      id: intent.id,
      providerId: intent.id,
      status: intent.status,
      amount: intent.amount,
      currency: intent.currency,
    };
  }

  async refundPayment(paymentId: string, amount?: number): Promise<IRefundResult> {
    const refund = await this.stripe.refunds.create({
      payment_intent: paymentId,
      amount,
    });
    return {
      id: refund.id,
      paymentId,
      amount: refund.amount,
      status: refund.status || 'pending',
    };
  }

  async getPaymentStatus(paymentId: string): Promise<IPaymentStatus> {
    const intent = await this.stripe.paymentIntents.retrieve(paymentId);
    return {
      id: intent.id,
      status: intent.status,
      amount: intent.amount,
      currency: intent.currency,
    };
  }

  async createSubscription(params: ICreateSubscriptionParams): Promise<ISubscriptionResult> {
    const subscription = await this.stripe.subscriptions.create({
      customer: params.customerId,
      items: [{ price: params.priceId }],
      metadata: params.metadata,
    });
    return {
      id: subscription.id,
      status: subscription.status,
      currentPeriodEnd: new Date(subscription.current_period_end * 1000),
    };
  }

  async cancelSubscription(subscriptionId: string): Promise<void> {
    await this.stripe.subscriptions.cancel(subscriptionId);
  }

  async handleWebhook(payload: any, signature: string): Promise<IWebhookEvent> {
    const webhookSecret = this.config.get<string>('STRIPE_WEBHOOK_SECRET', '');
    const event = this.stripe.webhooks.constructEvent(payload, signature, webhookSecret);
    return { type: event.type, data: event.data.object as Record<string, any> };
  }
}

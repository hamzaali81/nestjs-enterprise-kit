/**
 * Payment Provider Interface (Strategy Pattern)
 *
 * WHY: Abstracts payment provider implementations behind a common interface.
 * Allows adding new providers (Stripe, PayPal, JazzCash, Easypaisa, etc.)
 * without modifying existing business logic.
 *
 * TRADEOFF: Each provider has unique capabilities. The interface defines
 * the common denominator. Provider-specific features are exposed via
 * the metadata/options parameter.
 */
export interface IPaymentProvider {
  readonly name: string;

  createPaymentIntent(params: ICreatePaymentParams): Promise<IPaymentResult>;
  capturePayment(paymentId: string): Promise<IPaymentResult>;
  refundPayment(paymentId: string, amount?: number): Promise<IRefundResult>;
  getPaymentStatus(paymentId: string): Promise<IPaymentStatus>;
  createSubscription(params: ICreateSubscriptionParams): Promise<ISubscriptionResult>;
  cancelSubscription(subscriptionId: string): Promise<void>;
  handleWebhook(payload: any, signature: string): Promise<IWebhookEvent>;
}

export interface ICreatePaymentParams {
  amount: number;           // In smallest currency unit (cents)
  currency: string;
  customerId?: string;
  paymentMethodId?: string;
  description?: string;
  metadata?: Record<string, any>;
  idempotencyKey: string;   // Ensures exactly-once processing
}

export interface IPaymentResult {
  id: string;
  providerId: string;
  status: string;
  amount: number;
  currency: string;
  metadata?: Record<string, any>;
}

export interface IRefundResult {
  id: string;
  paymentId: string;
  amount: number;
  status: string;
}

export interface IPaymentStatus {
  id: string;
  status: string;
  amount: number;
  currency: string;
}

export interface ICreateSubscriptionParams {
  customerId: string;
  priceId: string;
  metadata?: Record<string, any>;
}

export interface ISubscriptionResult {
  id: string;
  status: string;
  currentPeriodEnd: Date;
}

export interface IWebhookEvent {
  type: string;
  data: Record<string, any>;
}

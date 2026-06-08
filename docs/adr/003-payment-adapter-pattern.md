# ADR-003: Payment Adapter Pattern

## Status: Accepted
## Date: 2024-01-01

## Context
Support multiple payment providers (Stripe, PayPal, JazzCash, Easypaisa) without coupling business logic to any single provider.

## Decision
Use the Adapter Pattern with a common IPaymentProvider interface. Each provider implements this interface. A PaymentProviderFactory selects the appropriate adapter at runtime based on configuration.

## Consequences
**Positive:** Adding a new provider requires only a new adapter class — no changes to business logic. Testable via mock adapters.
**Negative:** The common interface is the lowest common denominator. Provider-specific features require the metadata/options escape hatch.

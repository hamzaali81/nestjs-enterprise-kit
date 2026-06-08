# ADR-002: JWT Refresh Token Rotation

## Status: Accepted
## Date: 2024-01-01

## Context
Need secure authentication that supports horizontal scaling without shared server-side session state.

## Decision
Use JWT access tokens (short-lived, 15m) + refresh tokens (long-lived, 7d) with rotation. Each refresh token is single-use; using it issues a new pair and revokes the old one. If a revoked token is reused, all tokens for that user are invalidated (token theft detection).

## Consequences
**Positive:** Stateless auth scales horizontally. Token rotation limits exposure window.
**Negative:** Requires Redis/DB for refresh token tracking (not fully stateless).

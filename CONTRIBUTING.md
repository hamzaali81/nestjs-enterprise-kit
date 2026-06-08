# Contributing Guide

## Branching Strategy (Git Flow)

```
main          ← Production releases only. Protected — no direct commits.
├── develop   ← Integration branch. All features merge here first.
├── feature/* ← New features (branch from develop)
├── bugfix/*  ← Bug fixes (branch from develop)
├── hotfix/*  ← Critical production fixes (branch from main)
└── release/* ← Release candidates (branch from develop)
```

**Rules:**
- Never commit directly to `main` or `develop`
- All changes go through pull requests
- Squash merge for features, regular merge for releases
- Delete branches after merge

## Pull Request Rules

1. **Title**: Use conventional commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`)
2. **Description**: Include what, why, and how
3. **Tests**: Must include unit tests for new features
4. **Coverage**: Must not decrease overall coverage
5. **Review**: Minimum 2 approvals required
6. **CI**: All checks must pass

## Review Checklist

- [ ] Code follows project architecture (DDD, Clean Architecture)
- [ ] New code has appropriate error handling
- [ ] Database changes have migrations
- [ ] New endpoints have Swagger decorators
- [ ] Sensitive operations have audit logging
- [ ] New features have unit and integration tests
- [ ] No hardcoded secrets or credentials
- [ ] Environment variables documented in .env.example
- [ ] Code comments explain WHY, not WHAT

## Code Comments Policy

Every major implementation must include comments explaining:

1. **Why it exists** — The business or technical requirement
2. **Why it is needed** — What problem it solves
3. **Why this approach** — Why this solution over alternatives
4. **Tradeoffs** — Performance, complexity, or capability trade-offs
5. **Scalability** — How it behaves under load

Example:
```typescript
/**
 * Distributed Lock Service
 *
 * WHY IT EXISTS: Prevents concurrent modifications to shared resources
 * across multiple server instances.
 *
 * WHY NEEDED: Without distributed locking, two instances could process
 * the same payment simultaneously, causing double-charging.
 *
 * WHY THIS APPROACH: Uses Redis SET NX with TTL for simplicity and
 * performance. Alternatives like Redlock (multi-node) add complexity
 * we don't need with a single Redis primary.
 *
 * TRADEOFFS: Single Redis node is a SPOF for locks. If Redis goes
 * down, locks are lost. Acceptable for our use case since payment
 * idempotency keys provide a secondary safety net.
 *
 * SCALABILITY: O(1) lock acquisition. TTL prevents deadlocks.
 * Can upgrade to Redlock if we move to Redis Cluster.
 */
```

## Semantic Versioning

- **MAJOR** (X.0.0): Breaking API changes
- **MINOR** (0.X.0): New features, backward compatible
- **PATCH** (0.0.X): Bug fixes, backward compatible

## ADR (Architecture Decision Records)

For significant architectural decisions, create an ADR in `docs/adr/`:

```markdown
# ADR-001: Use TypeORM as Primary ORM

## Status: Accepted

## Context
We need an ORM that supports multiple databases...

## Decision
We chose TypeORM because...

## Consequences
- Positive: ...
- Negative: ...
```

# ADR-001: TypeORM as Primary ORM

## Status: Accepted
## Date: 2024-01-01

## Context
The boilerplate needs to support PostgreSQL, MySQL, MariaDB, MSSQL, and MongoDB. We need an ORM that supports multiple databases, has a mature ecosystem, and integrates well with NestJS.

## Decision
Use TypeORM as the primary ORM with Prisma as an alternative for teams that prefer schema-first development.

## Consequences
**Positive:** Multi-database support, decorators align with NestJS style, mature migration system.
**Negative:** TypeORM has known issues with complex queries and connection handling. The Prisma alternative mitigates this for teams that need it.

<p align="center">
  <img src="https://nestjs.com/img/logo-small.svg" width="120" alt="NestJS Logo" />
</p>

<h1 align="center">NestJS Enterprise Kit</h1>

<p align="center">
  The most complete, production-ready enterprise NestJS boilerplate.<br/>
  Clean Architecture &bull; DDD &bull; CQRS &bull; Event-Driven &bull; Cloud-Native
</p>

<p align="center">
  <a href="https://github.com/hamzaali81/nestjs-enterprise-kit/actions"><img src="https://img.shields.io/github/actions/workflow/status/hamzaali81/nestjs-enterprise-kit/ci.yml?branch=main&style=flat-square&label=CI" alt="CI" /></a>
  <a href="https://github.com/hamzaali81/nestjs-enterprise-kit/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue?style=flat-square" alt="License" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5.4-blue?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" /></a>
  <a href="https://nestjs.com/"><img src="https://img.shields.io/badge/NestJS-10-e0234e?style=flat-square&logo=nestjs&logoColor=white" alt="NestJS" /></a>
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-%3E%3D20-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js" /></a>
  <a href="https://www.docker.com/"><img src="https://img.shields.io/badge/Docker-Ready-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker" /></a>
  <a href="https://kubernetes.io/"><img src="https://img.shields.io/badge/Kubernetes-Ready-326CE5?style=flat-square&logo=kubernetes&logoColor=white" alt="K8s" /></a>
  <a href="https://github.com/hamzaali81/nestjs-enterprise-kit/stargazers"><img src="https://img.shields.io/github/stars/hamzaali81/nestjs-enterprise-kit?style=flat-square" alt="Stars" /></a>
</p>

<p align="center">
  <a href="#-quick-start">Quick Start</a> &bull;
  <a href="#-architecture">Architecture</a> &bull;
  <a href="#-features">Features</a> &bull;
  <a href="#-api-design">API Design</a> &bull;
  <a href="#-deployment">Deployment</a> &bull;
  <a href="#-contributing">Contributing</a>
</p>

---

## Why NestJS Enterprise Kit?

Most NestJS boilerplates give you a todo app. This gives you the architecture that **Stripe, Shopify, and Netflix** use in production — pre-built, tested, and ready to ship.

Built for teams that need to move fast without sacrificing engineering quality. Whether you're a startup launching your MVP or an enterprise modernizing legacy systems, this boilerplate eliminates months of architectural decisions.

**Built for:** SaaS, Fintech, Healthcare, E-commerce, Marketplaces, Logistics, AI Platforms, Government Systems.

---

## Quick Start

```bash
# Clone the repository
git clone https://github.com/hamzaali81/nestjs-enterprise-kit.git
cd nestjs-enterprise-kit

# Copy environment config
cp .env.example .env

# Start everything with Docker (PostgreSQL, Redis, Prometheus, Grafana, Jaeger)
npm run docker:dev

# Or install and run locally
npm install
npm run start:dev
```

The API is available at `http://localhost:3000/api/v1` with Swagger docs at `http://localhost:3000/docs`.

---

## Architecture

Built on **Clean Architecture + Hexagonal Architecture + Domain-Driven Design**, this boilerplate enforces clear boundaries between business logic and infrastructure.

```
src/
├── config/                          # Typed configuration modules
├── shared/                          # Cross-cutting concerns
│   ├── constants/                   # App-wide constants (no magic strings)
│   ├── decorators/                  # @CurrentUser, @Roles, @Permissions, @Public
│   ├── dtos/                        # Shared DTOs (Pagination, filters)
│   ├── enums/                       # Domain enums (UserRole, PaymentStatus, etc.)
│   ├── exceptions/                  # Exception hierarchy
│   │   └── base.exception.ts        # Domain → Validation → Auth → Infrastructure
│   ├── filters/                     # Global HTTP exception filter
│   ├── guards/                      # RBAC, ABAC, API Key, Throttle
│   ├── interceptors/                # Transform, Logging, Timeout
│   ├── interfaces/                  # IRepository<T>, IResponse, IPagination
│   ├── middleware/                   # Correlation ID propagation
│   ├── pipes/                       # UUID validation, custom pipes
│   └── utils/                       # Hash, pagination helpers
│
├── domain/                          # ── Bounded Contexts (DDD) ──
│   ├── auth/                        # JWT + refresh rotation, sessions, brute force
│   ├── user/                        # Users, roles, permissions, audit trail
│   ├── payment/                     # Multi-provider payments, wallet, ledger
│   ├── file/                        # Multi-cloud storage with adapters
│   ├── communication/               # Email + SMS with provider abstraction
│   └── notification/                # In-app, push, WebSocket notifications
│
├── infrastructure/                  # ── Technical Implementations ──
│   ├── database/                    # TypeORM + Prisma + Mongoose
│   │   ├── typeorm/                 # Migrations, base repository, subscribers
│   │   ├── prisma/                  # Prisma service with lifecycle hooks
│   │   └── mongoose/                # Schemas, MongoDB repositories
│   ├── redis/                       # Client, cache, pub/sub, distributed locks
│   ├── cache/                       # Read-through, write-through patterns
│   ├── queue/                       # BullMQ processors, job definitions
│   ├── logging/                     # Pino structured JSON logging
│   ├── observability/               # OpenTelemetry, Prometheus, health checks
│   ├── sentry/                      # Error tracking with context scrubbing
│   ├── websocket/                   # Socket.IO gateway, presence, typing
│   └── mcp/                         # Model Context Protocol integration
│
├── app.module.ts                    # Composition root
└── main.ts                          # Bootstrap with full middleware stack
```

### Design Patterns

| Pattern | Implementation | Purpose |
|:--------|:---------------|:--------|
| **Repository** | `IRepository<T>` interface + TypeORM/Prisma impl | Swap databases without touching business logic |
| **Strategy** | Payment, Storage, Email adapters | Add providers without modifying consumers |
| **Factory** | `PaymentProviderFactory` | Runtime provider selection based on config |
| **Adapter** | All external service integrations | Translate third-party APIs to internal contracts |
| **CQRS** | `@nestjs/cqrs` command/query handlers | Separate read and write optimization paths |
| **Specification** | Composable query conditions | Encapsulate business rules as reusable predicates |
| **Observer** | `EventEmitter2` domain events | Loose coupling between bounded contexts |
| **Interceptor** | Transform, Logging, Timeout | Cross-cutting concerns via AOP |
| **Decorator** | `@Roles`, `@Public`, `@CurrentUser` | Declarative route metadata |

### Architecture Diagram

```mermaid
graph TB
    subgraph Clients
        WEB[Web App] --> GW
        MOB[Mobile App] --> GW
        M2M[API Clients] --> GW
    end

    subgraph "API Gateway"
        GW[Helmet / CORS / Tiered Rate Limit]
        GW --> AUTH[JWT Auth + RBAC/ABAC]
        AUTH --> VER[API Versioning /v1]
    end

    subgraph "Request Pipeline"
        VER --> PIPE[Validation Pipe]
        PIPE --> AUD[Audit Interceptor]
        AUD --> XFORM[Transform Interceptor]
    end

    subgraph "Domain Layer (DDD bounded contexts)"
        XFORM --> A[Auth Module]
        XFORM --> U[User Module]
        XFORM --> P[Payment Module]
        XFORM --> F[File Module]
        XFORM --> C[Communication]
        XFORM --> N[Notification]
    end

    subgraph "Persistence (IRepository port)"
        TORM[TypeORM Repo]
        PRIS[Prisma Repo]
        MONG[Mongoose Repo]
        UOW[UnitOfWork / Tx]
    end

    subgraph "Security"
        ENC[AES-256-GCM Field Encryption]
        RED[Log Redaction]
        AUDLOG[(audit_logs append-only)]
    end

    subgraph Infrastructure
        DB[(PostgreSQL / MySQL)]
        MDB[(MongoDB)]
        REDIS[(Redis)]
        S3[Object Storage]
        Q[BullMQ Queues]
    end

    subgraph "AI / Agents"
        MCP[MCP Server - typed tools]
        RALPH[Ralph Loop Engine]
    end

    subgraph Observability
        OTEL[OpenTelemetry]
        PROM[Prometheus]
        GRAF[Grafana]
        SENTRY[Sentry]
    end

    A & U & P --> TORM & PRIS
    N --> MONG
    A & U & P --> UOW
    TORM & PRIS --> DB
    MONG --> MDB
    A & U & P --> REDIS
    F --> S3
    C --> Q
    U & P --> ENC
    AUD --> AUDLOG
    MCP -. safe read-only .-> U
```

---

## Features

### Authentication & Security

| Feature | Status | Description |
|:--------|:------:|:------------|
| JWT Access Tokens | :white_check_mark: | Short-lived (15m) stateless tokens |
| Refresh Token Rotation | :white_check_mark: | Single-use tokens with theft detection |
| Session Tracking | :white_check_mark: | Per-device session management |
| RBAC Guards | :white_check_mark: | Role-based access via `@Roles()` decorator |
| ABAC Guards | :white_check_mark: | Attribute-based access via `@Permissions()` |
| API Key Auth | :white_check_mark: | Machine-to-machine authentication |
| Brute Force Protection | :white_check_mark: | Account lockout after N failed attempts |
| Device Fingerprinting | :white_check_mark: | Track sessions across devices |
| Audit Logging | :white_check_mark: | Every sensitive operation logged |
| Helmet + CORS + CSRF | :white_check_mark: | Security headers and origin control |
| Rate Limiting | :white_check_mark: | Per-IP and per-user throttling |

### Payment Processing

| Provider | Status | Features |
|:---------|:------:|:---------|
| Stripe | :white_check_mark: | Payments, subscriptions, refunds, webhooks |
| PayPal | :hammer_and_wrench: | Payment intents, webhooks |
| JazzCash | :hammer_and_wrench: | Pakistan local payments |
| Easypaisa | :hammer_and_wrench: | Pakistan local payments |
| Apple Pay / Google Pay | :hammer_and_wrench: | Mobile wallet payments |
| RevenueCat | :hammer_and_wrench: | Subscription management |

**Architecture:** Adapter Pattern with `IPaymentProvider` interface. Wallet system with double-entry ledger, idempotent transactions, and distributed locking via Redis.

### File Storage

| Provider | Status | Features |
|:---------|:------:|:---------|
| Local Filesystem | :white_check_mark: | Development and small deployments |
| AWS S3 | :white_check_mark: | Production cloud storage |
| Google Cloud Storage | :hammer_and_wrench: | GCS adapter |
| Azure Blob Storage | :hammer_and_wrench: | Azure adapter |
| Cloudflare R2 | :hammer_and_wrench: | S3-compatible, zero egress |

**Features:** Signed URLs, chunked uploads, MIME validation, thumbnail generation, virus scanning ready.

### Communication

| Channel | Providers | Status |
|:--------|:----------|:------:|
| Email | SMTP, SendGrid, Mailgun, AWS SES | :white_check_mark: |
| SMS | Twilio, Vonage, MessageBird | :white_check_mark: |
| Push | FCM, APNs | :hammer_and_wrench: |

**Templates:** MJML + Handlebars for responsive HTML emails. Pre-built templates for verification, welcome, password reset, MFA, and invoices.

### Database Support

| Database | ORM | Status |
|:---------|:----|:------:|
| PostgreSQL | TypeORM / Prisma | :white_check_mark: |
| MongoDB | Mongoose | :white_check_mark: |
| MySQL | TypeORM | :white_check_mark: |
| MariaDB | TypeORM | :white_check_mark: |
| MSSQL | TypeORM | :white_check_mark: |

**Features:** Abstract repository pattern (one `IRepository<T>` contract across TypeORM, Prisma, and Mongoose), connection pooling, read replicas with read/write splitting, `UnitOfWork` transactions with serialization-conflict retries, keyset (cursor) pagination, migration system, query optimization, and slow-query monitoring. Full guide: **[docs/database.md](docs/database.md)**.

### Security & Compliance

| Control | Implementation | Status |
|:--------|:---------------|:------:|
| Field-level encryption (PHI) | AES-256-GCM `EncryptionService` + `encryptedColumn()` transformer | :white_check_mark: |
| Searchable encryption | HMAC-SHA256 blind indexes | :white_check_mark: |
| Secret/PHI log redaction | Pino redact + `redact()` util | :white_check_mark: |
| HIPAA audit trail | `@Audit()` + `AuditInterceptor` → append-only `audit_logs` | :white_check_mark: |
| Tiered rate limiting | `global` / `auth` / `heavy` throttlers, keyed by IP + user | :white_check_mark: |
| Account lockout, JWT rotation, RBAC/ABAC | guards + auth domain | :white_check_mark: |

See **[SECURITY.md](SECURITY.md)** and the HIPAA control mapping in **[docs/compliance/HIPAA.md](docs/compliance/HIPAA.md)**.

### AI Agents, MCP & Loop Engineering

| Piece | What it is | Status |
|:------|:-----------|:------:|
| Agent rule files | `CLAUDE.md`, `AGENTS.md`, `.cursorrules` steer AI tools & reduce hallucination | :white_check_mark: |
| MCP server | Typed, least-privilege tools over Model Context Protocol (`npm run mcp:server`) | :white_check_mark: |
| Ralph | Autonomous "loop engineering" driver: one verified diff per iteration | :white_check_mark: |

See **[docs/ai-agents.md](docs/ai-agents.md)**.

### Observability

| Tool | Purpose | Status |
|:-----|:--------|:------:|
| OpenTelemetry | Distributed tracing | :white_check_mark: |
| Prometheus | Metrics collection | :white_check_mark: |
| Grafana | Dashboards & visualization | :white_check_mark: |
| Loki | Log aggregation | :white_check_mark: |
| Tempo / Jaeger | Trace visualization | :white_check_mark: |
| Sentry | Error tracking & performance | :white_check_mark: |
| Pino | Structured JSON logging | :white_check_mark: |

### Background Processing

| Feature | Status | Description |
|:--------|:------:|:------------|
| BullMQ Queues | :white_check_mark: | 7 pre-configured queues (email, SMS, notification, file, payment, audit, reconciliation) |
| Delayed Jobs | :white_check_mark: | Schedule jobs for future execution |
| Retry with Backoff | :white_check_mark: | Exponential backoff on failure |
| Dead Letter Queue | :white_check_mark: | Failed jobs preserved for debugging |
| Priority Queues | :white_check_mark: | Critical jobs processed first |
| Rate-Limited Jobs | :white_check_mark: | Throttle external API calls |

### Real-time (WebSocket)

| Feature | Status |
|:--------|:------:|
| Socket.IO Gateway | :white_check_mark: |
| JWT Authentication | :white_check_mark: |
| Redis Adapter (horizontal scaling) | :white_check_mark: |
| Presence Tracking | :white_check_mark: |
| Typing Indicators | :white_check_mark: |
| User-specific Rooms | :white_check_mark: |
| Event Broadcasting | :white_check_mark: |

---

## API Design

### Universal Response Format

Every endpoint returns a consistent structure — inspired by Stripe's API design:

```json
// Success
{
  "success": true,
  "message": "User created successfully",
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe"
  },
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1543,
    "totalPages": 78,
    "hasNext": true,
    "hasPrevious": false
  },
  "timestamp": "2024-06-08T12:00:00.000Z",
  "requestId": "550e8400-e29b-41d4-a716-446655440000"
}
```

```json
// Error
{
  "success": false,
  "message": "User with email already exists",
  "error": {
    "code": "CONFLICT",
    "details": { "email": "user@example.com" }
  },
  "timestamp": "2024-06-08T12:00:00.000Z",
  "requestId": "550e8400-e29b-41d4-a716-446655440000"
}
```

### API Standards

- **Versioning:** URI-based (`/api/v1/`, `/api/v2/`)
- **Pagination:** Offset + cursor-based with configurable page size (max 100)
- **Filtering & Sorting:** Query parameters with validation
- **Correlation ID:** `X-Correlation-ID` header propagated across services
- **Rate Limiting:** Per-IP and per-user with configurable windows
- **Validation:** `class-validator` with whitelist and transform
- **Serialization:** `class-transformer` with `@Exclude()` for sensitive fields
- **Documentation:** Auto-generated Swagger/OpenAPI at `/docs`

---

## Deployment

### Docker

```bash
# Development (with hot reload, PostgreSQL, Redis, observability stack)
npm run docker:dev

# Production (multi-stage build, 3 replicas, resource limits)
npm run docker:prod
```

The production Dockerfile uses a 3-stage build (deps → build → runtime) that produces a ~200MB Alpine image running as a non-root user.

### Kubernetes

```bash
# Apply base manifests
kubectl apply -f k8s/base/

# Or use environment overlays
kubectl apply -k k8s/overlays/production/
```

**Included manifests:** Deployment (rolling update, 3 replicas), Service, HPA (CPU/memory auto-scaling 3→20 pods), Ingress (nginx, TLS, rate limiting), ConfigMap, and health probes (startup, liveness, readiness).

### CI/CD Pipeline

GitHub Actions pipeline runs on every PR:

```
Lint → Test (with PostgreSQL + Redis) → Security Scan (Snyk + Trivy) → Docker Build → Deploy
```

---

## Exception Hierarchy

Structured exception handling with domain-specific error codes:

```
BaseException
├── DomainException              → 422 Unprocessable Entity
├── ValidationException          → 400 Bad Request
├── AuthenticationException      → 401 Unauthorized
├── AuthorizationException       → 403 Forbidden
├── EntityNotFoundException      → 404 Not Found
├── ConflictException            → 409 Conflict
├── RateLimitException           → 429 Too Many Requests
├── ExternalServiceException     → 502 Bad Gateway
└── InfrastructureException      → 503 Service Unavailable
```

The global exception filter catches all exceptions, formats them into the universal error response, and logs 5xx as errors and 4xx as warnings with correlation IDs for tracing.

---

## Testing

```bash
npm run test              # Unit tests (Jest)
npm run test:watch        # Watch mode
npm run test:cov          # Coverage report
npm run test:e2e          # End-to-end tests (Supertest)
npm run test:integration  # Integration tests
npm run test:load         # Load tests (K6)
```

**K6 Load Test Scenarios:**

| Scenario | VUs | Duration | Threshold |
|:---------|:----|:---------|:----------|
| Smoke | 1 | 30s | p95 < 500ms |
| Average | 50 | 5m | p95 < 500ms |
| Stress | 200 | 10m | p99 < 1000ms |
| Spike | 500 | 2m | Error rate < 1% |

---

## Environment Variables

All configuration is managed through environment variables with typed config modules. See [`.env.example`](./.env.example) for the complete list covering:

- Application settings (port, CORS, API prefix)
- Authentication (JWT secrets, token expiration)
- Database (PostgreSQL, MongoDB connection strings)
- Redis (host, port, password, key prefix)
- Storage (S3, GCS, Azure, R2 credentials)
- Email & SMS provider credentials
- Payment provider keys
- Observability endpoints (OTLP, Sentry DSN)
- Rate limiting configuration
- Queue settings

---

## Tech Stack

| Category | Technologies |
|:---------|:------------|
| **Runtime** | Node.js 20+, TypeScript 5.4 |
| **Framework** | NestJS 10, Express |
| **API** | REST, GraphQL (Apollo), WebSocket (Socket.IO), Microservices |
| **Database** | PostgreSQL, MongoDB, MySQL, MariaDB, MSSQL |
| **ORM** | TypeORM, Prisma, Mongoose |
| **Cache** | Redis (ioredis), cache-manager |
| **Queue** | BullMQ |
| **Auth** | Passport, JWT, bcrypt |
| **Validation** | class-validator, class-transformer, Joi |
| **Logging** | Pino, Winston |
| **Tracing** | OpenTelemetry, Jaeger, Tempo |
| **Metrics** | Prometheus, prom-client |
| **Errors** | Sentry |
| **Email** | Nodemailer, SendGrid, MJML, Handlebars |
| **SMS** | Twilio |
| **Storage** | AWS S3, GCS, Azure Blob, Cloudflare R2 |
| **Payments** | Stripe |
| **Docs** | Swagger/OpenAPI, Compodoc |
| **Testing** | Jest, Supertest, K6, Stryker (mutation) |
| **CI/CD** | GitHub Actions, Docker, Kubernetes |
| **Security** | Helmet, CORS, rate limiting, CSRF |

---

## Contributing

We welcome contributions from the community. Please read our [Contributing Guide](./CONTRIBUTING.md) before submitting a pull request.

**Key rules:**

- No direct commits to `main` — all changes via PR
- Conventional commits (`feat:`, `fix:`, `docs:`, `refactor:`)
- 2 approvals required for merge
- Tests required for new features
- Code comments must explain **why**, not what

See also: [Architecture Decision Records](./docs/adr/)

---

## Roadmap

- [ ] GraphQL resolvers for all domain modules
- [ ] Multi-tenancy support (schema-per-tenant)
- [ ] Complete PayPal, JazzCash, Easypaisa adapters
- [ ] GCS and Azure storage adapters
- [ ] Push notification service (FCM + APNs)
- [ ] Admin dashboard module
- [ ] Terraform infrastructure-as-code
- [ ] Helm chart with production defaults
- [ ] SDK generation from OpenAPI spec
- [ ] MCP server mode (expose tools to AI agents)
- [ ] i18n / localization support
- [ ] Feature flags integration (LaunchDarkly/Unleash)

---

## License

MIT License. See [LICENSE](./LICENSE) for details.

---

<p align="center">
  Built with :heart: by <a href="https://github.com/hamzaali81">Hamza Ali</a>
</p>

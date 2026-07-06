# Security Policy

## Supported versions

| Version | Supported |
| ------- | --------- |
| 1.x     | ✅        |

## Reporting a vulnerability

**Do not open a public issue for security problems.**

Email **hamzaali81811@gmail.com** with:

- a description of the vulnerability and its impact,
- steps to reproduce (PoC if possible),
- affected version/commit.

You'll get an acknowledgement within **72 hours** and a remediation timeline
after triage. Please give us a reasonable disclosure window (90 days) before
going public. We credit reporters unless you prefer to remain anonymous.

## What this project does to stay secure

### Transport & headers
- `helmet` sets secure HTTP headers; HSTS/CSP should be tuned per deployment.
- CORS is allow-list based (`APP_CORS_ORIGINS`), credentials enabled explicitly.
- Cookies are `httpOnly` + `secure` in production; CSRF protection available.

### Authentication & authorization
- JWT access tokens (short-lived) + rotating refresh tokens with reuse
  detection (see `docs/adr/002-jwt-refresh-token-rotation.md`).
- RBAC + ABAC guards (`roles.guard`, `permissions.guard`), API-key guard.
- Account lockout after repeated failed logins (`failedLoginAttempts`,
  `lockedUntil`).

### Data protection
- **Field-level encryption** (AES-256-GCM) for PHI/sensitive columns via
  `EncryptionService` and the `encryptedColumn()` TypeORM transformer.
- **Blind indexes** (HMAC-SHA256) allow equality search over encrypted columns
  without exposing plaintext.
- **Redaction** of secrets and PHI from logs, traces, and error payloads
  (`src/infrastructure/security/redaction.ts`), enforced in the Pino logger.
- Passwords hashed with bcrypt.

### Rate limiting & abuse
- Tiered throttling (`global`/`auth`/`heavy`) keyed by IP + user id.
- Request timeouts and DB `statement_timeout` prevent slowloris / runaway queries.

### Auditability
- HIPAA-style audit trail via `@Audit()` + `AuditInterceptor`, append-only
  `audit_logs`, correlation IDs on every request.

### Supply chain
- Dependabot/`npm audit` in CI; lockfile committed; least-privilege container
  user in the Docker image.

### Secrets
- No secrets in the repo. `.env` is git-ignored; `.env.example` documents keys.
- Production secrets belong in a KMS/secret manager, not files.

See `docs/compliance/HIPAA.md` for the compliance control mapping.

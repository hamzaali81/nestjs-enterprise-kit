# HIPAA Compliance Notes

> **Scope & disclaimer.** This document maps the technical controls in this
> boilerplate to the HIPAA Security Rule so engineering teams can build on a
> compliant foundation. **Software alone cannot make an organization
> HIPAA-compliant.** Compliance also requires administrative and physical
> safeguards, a signed Business Associate Agreement (BAA) with every vendor
> that touches PHI (cloud, email, SMS, error tracking, etc.), workforce
> training, risk assessments, and policies. Treat this as an engineering
> checklist, not legal advice.

## What counts as PHI here

Protected Health Information = individually identifiable health information.
In this codebase, treat as PHI: names tied to health context, MRN, diagnosis,
medication, DOB, SSN, contact info linked to care, and any free-text that could
contain the above. All such fields must be **encrypted at rest** and **redacted
from logs**.

## Technical Safeguards — control mapping (§164.312)

| HIPAA control | Requirement | How this repo addresses it |
| --- | --- | --- |
| §164.312(a)(1) Access control | Unique user ID, least privilege | JWT auth + RBAC/ABAC guards; per-user identity on every request |
| §164.312(a)(2)(iv) Encryption at rest | Encrypt ePHI | `EncryptionService` (AES-256-GCM) + `encryptedColumn()` transformer |
| §164.312(b) Audit controls | Record access to ePHI | `@Audit()` + `AuditInterceptor` → append-only `audit_logs` |
| §164.312(c) Integrity | Detect improper alteration | GCM auth tags on encrypted fields; recommended hash-chaining of audit rows |
| §164.312(d) Person/entity auth | Verify identity | Password (bcrypt) + JWT + refresh-token rotation with reuse detection |
| §164.312(e)(1) Transmission security | Encrypt in transit | TLS termination (ingress/helmet HSTS); DB SSL option |
| §164.308(a)(1) Risk management | Reduce risks | Rate limiting, timeouts, dependency scanning, structured logging |
| §164.308(a)(5) Log-in monitoring | Detect bad logins | Failed-attempt counter + account lockout; `security()` log sink |
| §164.312(a)(2)(iii) Automatic logoff | Session expiry | Short-lived access tokens; session `expiresAt` |

## Engineering checklist

### Encryption
- [ ] Set `ENCRYPTION_KEY` from a KMS/secret manager in every non-dev env.
- [ ] Annotate all PHI columns with `transformer: encryptedColumn()`.
- [ ] Use `EncryptionService.blindIndex()` for any PHI you must search by.
- [ ] Enable DB SSL (`DB_SSL=true`) and TLS at the ingress.

### Audit & logging
- [ ] Add `@Audit('<action>', '<resource>')` to every route that reads/writes PHI.
- [ ] Persist `audit.log` events to `audit_logs`; retain ≥ 6 years.
- [ ] Hash-chain audit rows (`hash = sha256(prevHash + payload)`) for tamper evidence.
- [ ] Confirm no PHI/secret appears in logs — extend `SENSITIVE_KEYS` as models grow.
- [ ] Ship logs to a BAA-covered, access-controlled sink; restrict who can read them.

### Access & sessions
- [ ] Enforce least-privilege roles; review role grants.
- [ ] Keep access-token TTL short; rotate refresh tokens; revoke on logout.
- [ ] MFA for privileged accounts (add at the identity provider).

### Data lifecycle
- [ ] Define retention + secure deletion for PHI (crypto-shredding: destroy the key).
- [ ] Ensure backups are encrypted and BAA-covered.
- [ ] Minimize PHI: don't collect or log what you don't need.

### Vendors / BAAs
- [ ] BAA in place with cloud, DB host, email (SendGrid), SMS (Twilio), error
      tracking (Sentry), and any AI/MCP endpoint that could receive PHI.
- [ ] **Never** send PHI to the MCP server / AI tools unless the endpoint is
      BAA-covered. The MCP tools here return non-sensitive data only by design.

## Breach considerations
- Correlation IDs + audit trail support the investigation and notification
  obligations under the Breach Notification Rule (§164.400–414).
- Keep an incident-response runbook; know your 60-day notification window.

# CLAUDE.md — Agent Operating Guide

This file tells AI coding agents (Claude Code, Cursor, Windsurf, Copilot, etc.)
how to work in this repository safely and correctly. **Read it fully before
making changes.** `AGENTS.md` and `.cursorrules` point here; this is the source
of truth.

## What this project is

A production-grade **NestJS monolith** built with Clean Architecture, DDD
bounded contexts, and hexagonal ports/adapters. It ships auth, payments,
files, notifications, communication, observability, multi-database support
(TypeORM + Prisma + Mongoose), and HIPAA-oriented security controls.

## Golden rules (do not violate)

1. **Never invent APIs, env vars, columns, or packages.** If you are not sure a
   symbol exists, search for it (`rg`) or use the MCP `list_api_routes` tool.
   Prefer saying "I could not verify X" over guessing. Unverified claims are
   worse than no claim.
2. **Respect the layering.** Dependencies point inward:
   `domain` → depends on nothing infrastructural; `infrastructure` implements
   domain interfaces; `shared` is cross-cutting and imports neither domain nor
   infrastructure. Do not import `infrastructure/*` from `domain/*` — depend on
   the interface in `shared/interfaces` or the domain's own port.
3. **No secrets in code, logs, tests, or commits.** Sensitive fields are listed
   in `src/infrastructure/security/redaction.ts`. If you add a sensitive field,
   add it there too.
4. **All new endpoints must**: use a DTO with `class-validator`, be versioned
   (`@Version('1')` or URI prefix), return through the global
   `TransformInterceptor`, throw typed exceptions from `shared/exceptions`, and
   carry Swagger decorators.
5. **Money and PHI paths require tests.** Any change under `domain/payment` or
   anything touching encrypted/PHI fields must include or update tests.
6. **Prefer editing over rewriting.** Make minimal, reviewable diffs. Keep the
   existing file header comment style (WHY / APPROACH / TRADEOFFS).

## Where things live

| Concern | Path |
| --- | --- |
| Bounded contexts (business logic) | `src/domain/<context>/` |
| Ports / interfaces | `src/shared/interfaces/`, `src/domain/*/interfaces/` |
| ORM/ODM adapters | `src/infrastructure/database/{typeorm,prisma,mongoose}/` |
| Cross-cutting security | `src/infrastructure/security/` |
| Observability | `src/infrastructure/observability/`, `logging/`, `sentry/` |
| Global request pipeline | `src/shared/{filters,interceptors,guards,pipes,middleware}/` |
| Config (typed, namespaced) | `src/config/` |
| MCP server for agents | `src/infrastructure/mcp/server/mcp-server.ts` |

## Commands

```bash
npm run start:dev        # watch mode
npm run lint             # eslint --fix
npm run test             # unit tests
npm run test:e2e         # end-to-end
npm run build            # tsc build (must pass before committing)
npm run migration:generate -- src/.../Name   # TypeORM migration
npm run prisma:migrate   # Prisma migration
```

## Definition of done for any change

- [ ] `npm run build` passes (no type errors)
- [ ] `npm run lint` passes
- [ ] Relevant tests added/updated and green
- [ ] No new secret, no new plaintext-logged sensitive field
- [ ] Public API changes reflected in Swagger + `README.md`
- [ ] Conventional Commit message (see `CONTRIBUTING.md`)

## Anti-hallucination checklist (run this before you answer or commit)

1. Did I read the actual file, or am I assuming its contents?
2. Does every import path resolve to a real file?
3. Does every env var I referenced exist in `.env.example`?
4. Did I run or type-check the change rather than assert it works?
5. Am I stating verified facts, or filling gaps with plausible-sounding text?

If you cannot satisfy an item, say so explicitly in your summary.

# AGENTS.md

This repository follows the [agents.md](https://agents.md) convention for AI
coding agents. The full operating guide lives in **[CLAUDE.md](./CLAUDE.md)** —
read it first.

## TL;DR for agents

- **Architecture:** NestJS, Clean Architecture + DDD. Dependencies point inward
  (`domain` ← `infrastructure`). Never import infrastructure from domain.
- **Verify, don't guess.** Use `rg` and the MCP `list_api_routes` tool to ground
  claims about routes, env vars, and symbols. Do not invent APIs.
- **Build must pass:** `npm run build && npm run lint && npm run test`.
- **Security:** no secrets in code/logs; add sensitive fields to
  `src/infrastructure/security/redaction.ts`; PHI must be encrypted at rest.
- **Every endpoint:** DTO + validation + versioning + Swagger + typed exception.
- **Commits:** Conventional Commits (`feat:`, `fix:`, `chore:` …), signed-off.

## Task loop (Ralph)

Autonomous, iterative work is driven by the Ralph loop under
[`scripts/ralph/`](./scripts/ralph/). It reads `scripts/ralph/BACKLOG.md`,
picks the top item, implements it, runs the checks, and commits — one small
verified step per iteration. See `scripts/ralph/README.md`.

## MCP

An MCP server (`src/infrastructure/mcp/server/mcp-server.ts`) exposes safe,
schema-validated tools so agents interact with the system through a typed
surface instead of raw shell/DB access. Mutations are disabled unless
`MCP_ALLOW_MUTATIONS=true`.

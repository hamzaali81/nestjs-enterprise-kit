# AI Agents, MCP & Loop Engineering

This repo is built to be worked on **by AI agents safely**, and to **expose
itself to agents safely**. Three pieces make that work:

1. **Rule files** that steer any agent (`CLAUDE.md`, `AGENTS.md`, `.cursorrules`).
2. **An MCP server** that gives agents a typed, least-privilege tool surface.
3. **Ralph** — a loop-engineering driver for autonomous, verified iteration.

## 1. Agent rule files

| File | Read by |
| --- | --- |
| `CLAUDE.md` | Claude Code / Claude Desktop — the full operating guide (source of truth) |
| `AGENTS.md` | Any [agents.md](https://agents.md)-aware tool (Codex, Cursor, etc.) |
| `.cursorrules` | Cursor / Windsurf |

They encode the same non-negotiables: respect the architecture layering, never
invent APIs/env vars/columns, never log secrets or PHI, every endpoint gets a
DTO + versioning + Swagger + typed exceptions, and **build/lint/test must pass**.

### Anti-hallucination strategy

- **Ground, don't guess.** Agents are told to verify with `rg` and the MCP
  `list_api_routes` tool before claiming an endpoint or symbol exists.
- **Tests are ground truth.** Fabricated code fails the verification gate and is
  reverted, so hallucinations can't be committed.
- **Typed tool surface.** The MCP server rejects malformed arguments via Zod
  schemas, so the model can't invent parameters.
- **Explicit uncertainty.** Agents must state what they *verified* vs *assumed*.

## 2. MCP server

`src/infrastructure/mcp/server/mcp-server.ts` implements a Model Context
Protocol server over stdio. It exposes curated, schema-validated tools
(`health_check`, `list_api_routes`, `get_user_summary`) so an AI client
(Claude Desktop, Cursor, a CI bot) interacts through a safe surface instead of
raw shell or database access.

Design guarantees:
- Every tool has a strict Zod validator; bad args are rejected before any code runs.
- Read-only by default. Mutating tools are hidden unless `MCP_ALLOW_MUTATIONS=true`.
- Outputs never include secrets, tokens, or PHI, and return grounded
  "not found" contracts instead of fabricated data.

### Run / register

```bash
npm run mcp:server          # dev (ts-node, stdio)
npm run build && npm run mcp:server:prod
```

Claude Desktop (`claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "nestjs-enterprise": {
      "command": "node",
      "args": ["dist/infrastructure/mcp/server/mcp-server.js"],
      "env": { "MCP_ALLOW_MUTATIONS": "false" }
    }
  }
}
```

Add a tool by appending a `ToolDef` (name, description, `mutating`, JSON
`inputSchema`, matching Zod `validator`, `handler`) to the `tools` array. Wire
the handler to a real service (e.g. `UserService`) to return live data.

## 3. Ralph — loop engineering

`scripts/ralph/` runs an agent in a tight loop: **pick one backlog item →
smallest diff → build+lint+test → commit → repeat.** The verification gate is
what keeps autonomous work honest — nothing that fails the tests is committed.

```bash
export AGENT_CMD="claude -p"        # your headless agent CLI
DRY_RUN=1 ./scripts/ralph/ralph.sh  # preview the prompt
MAX_ITERS=15 ./scripts/ralph/ralph.sh
```

Steer the work by editing `scripts/ralph/BACKLOG.md`. Full details in
`scripts/ralph/README.md`.

> ⚠️ **PHI + AI.** Never send PHI to an AI/MCP endpoint that isn't covered by a
> BAA. The bundled MCP tools deliberately return only non-sensitive data.

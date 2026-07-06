# Ralph backlog

One item per line. Ralph works the top **unchecked** (`- [ ]`) item each
iteration, then marks it `- [x]` with a note. Keep items small enough to
finish and verify in a single pass. Order = priority.

## Ready

- [ ] Wire `get_user_summary` MCP tool to a real `UserService.findByIdSafe(id)`
      that returns only non-sensitive fields (id, status, roles, createdAt).
- [ ] Add a `blindIndex` email column + migration so encrypted emails remain
      searchable by exact match (see EncryptionService.blindIndex).
- [ ] Implement a concrete `UserPrismaRepository` extending `BasePrismaRepository`
      and unit-test its pagination + soft-delete behaviour.
- [ ] Add `@Audit('view','user')` to the user read endpoints and an event
      listener that persists `audit.log` events to the `audit_logs` table with
      hash-chaining for tamper evidence.
- [ ] Add contract tests asserting every controller response conforms to the
      universal `ISuccessResponse` / `IErrorResponse` shape.
- [ ] Add a k6 threshold to `test/load/scenarios.js` failing CI if p95 > 300ms.

## Done

<!-- Ralph appends completed items here with a one-line note. -->

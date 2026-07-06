# Ralph — Loop Engineering for this repo

**Ralph** is a minimal autonomous-agent loop. Instead of asking an AI to build
everything at once (which produces large, unverifiable, hallucination-prone
diffs), Ralph runs many tiny, verified iterations:

```
pick 1 backlog item → implement smallest diff → build+lint+test → commit → repeat
```

The verification gate is the whole point: **a change that doesn't pass
`build + lint + test` is never committed.** That single rule is what keeps an
autonomous agent honest.

## Files

| File | Purpose |
| --- | --- |
| `ralph.sh` | The loop driver. Runs the agent, gates on tests, commits. |
| `PROMPT.md` | The instruction given to the agent every iteration. |
| `BACKLOG.md` | Prioritised task list. Ralph works the top unchecked item. |

## Run it

```bash
# 1. Point Ralph at your agent CLI (headless / print mode):
export AGENT_CMD="claude -p"          # or your Cursor/Codex/OpenAI wrapper

# 2. Dry run first — see the prompt, call nothing:
DRY_RUN=1 ./scripts/ralph/ralph.sh

# 3. Real run on a dedicated branch:
MAX_ITERS=15 ./scripts/ralph/ralph.sh
```

Ralph refuses to run on `main`/`master` and creates a `ralph/auto` branch.
**Always review the commits before merging.**

## How this reduces hallucination

- The agent is told to verify, not guess (see `PROMPT.md` + `CLAUDE.md`).
- Tests are the ground truth — fabricated code fails the gate and is reverted.
- One small item per loop keeps each diff human-reviewable.
- The MCP server gives the agent a typed, safe surface instead of raw access.

## Tuning

- Edit `BACKLOG.md` to steer the work. Keep items small and testable.
- Adjust the gate in `verify()` inside `ralph.sh` (e.g. add `test:e2e`).
- Set `RALPH_BRANCH` to isolate parallel experiments.

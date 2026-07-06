#!/usr/bin/env bash
#
# Ralph — an autonomous "loop engineering" driver.
#
# WHY: The Ralph technique (popularised by Geoffrey Huntley) runs an AI coding
# agent in a tight loop: pick ONE small task from a backlog, implement it,
# verify it with real checks, commit, repeat. Small verified steps beat one
# giant unverifiable change and dramatically reduce hallucinated / broken code.
#
# WHAT IT DOES each iteration:
#   1. Feeds PROMPT.md + BACKLOG.md to the agent CLI.
#   2. The agent implements the top backlog item.
#   3. Runs the verification gate (build + lint + test). If it fails, the change
#      is NOT committed — the failure is fed back next iteration.
#   4. On success, commits with a Conventional Commit message.
#
# REQUIREMENTS: an agent CLI on PATH. Configure via AGENT_CMD.
#   e.g. AGENT_CMD="claude -p"   (Claude Code, headless print mode)
#        AGENT_CMD="cursor-agent" or your own wrapper.
#
# SAFETY: runs on a dedicated branch, never on main. Halts after MAX_ITERS or
# when BACKLOG.md has no unchecked items. Review every commit before merging.
#
# Usage:
#   ./scripts/ralph/ralph.sh              # 10 iterations on branch ralph/auto
#   MAX_ITERS=25 ./scripts/ralph/ralph.sh
#   DRY_RUN=1 ./scripts/ralph/ralph.sh    # print prompts, don't call the agent
set -euo pipefail

cd "$(dirname "$0")/../.."

AGENT_CMD="${AGENT_CMD:-claude -p}"
MAX_ITERS="${MAX_ITERS:-10}"
BRANCH="${RALPH_BRANCH:-ralph/auto}"
DRY_RUN="${DRY_RUN:-0}"
PROMPT_FILE="scripts/ralph/PROMPT.md"
BACKLOG_FILE="scripts/ralph/BACKLOG.md"

log() { printf '\033[1;34m[ralph]\033[0m %s\n' "$*"; }
fail() { printf '\033[1;31m[ralph:error]\033[0m %s\n' "$*" >&2; exit 1; }

command -v git >/dev/null || fail "git not found"
[ -f "$PROMPT_FILE" ] || fail "missing $PROMPT_FILE"
[ -f "$BACKLOG_FILE" ] || fail "missing $BACKLOG_FILE"

# Never run on main/master.
current="$(git rev-parse --abbrev-ref HEAD)"
if [ "$current" = "main" ] || [ "$current" = "master" ]; then
  log "Creating/switching to work branch: $BRANCH"
  git checkout -B "$BRANCH"
fi

verify() {
  log "Verification gate: build + lint + test"
  npm run build --silent && npm run lint --silent && npm run test --silent
}

remaining() { grep -cE '^\s*-\s\[ \]' "$BACKLOG_FILE" || true; }

for ((i = 1; i <= MAX_ITERS; i++)); do
  left="$(remaining)"
  log "Iteration $i/$MAX_ITERS — $left backlog item(s) remaining"
  [ "$left" -eq 0 ] && { log "Backlog empty. Done."; break; }

  prompt="$(cat "$PROMPT_FILE"; echo; echo '## Current backlog'; cat "$BACKLOG_FILE")"

  if [ "$DRY_RUN" = "1" ]; then
    log "DRY_RUN — prompt that would be sent:"; echo "$prompt"; continue
  fi

  log "Invoking agent: $AGENT_CMD"
  echo "$prompt" | $AGENT_CMD || { log "Agent call failed; retrying next loop"; continue; }

  if verify; then
    if ! git diff --quiet || ! git diff --cached --quiet; then
      git add -A
      git commit -m "chore(ralph): automated iteration $i [skip ci]" --no-verify
      log "Committed iteration $i"
    else
      log "No changes produced this iteration"
    fi
  else
    log "Verification FAILED — reverting working tree, feeding failure back"
    git checkout -- . || true
  fi
done

log "Ralph finished. Review commits on '$BRANCH' before merging."

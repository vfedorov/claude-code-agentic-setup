# Project context (template)

## What this is
One paragraph: what the product does, who uses it, what must never break.

## Run it
- Install: `...`
- Dev server: `...`
- Tests: `...` (the agent runs these before saying "done")
- Lint / typecheck: `...`

## Conventions
- Language and framework versions.
- Where things live (one line per top-level folder).
- Naming, error handling and logging rules that are specific to this repo.

## Rules for agents
- Work in a branch or worktree, never on `main`.
- Small commits with conventional messages; no commit without a passing test run.
- Do not edit generated files, migrations already applied in production, or vendored code.
- If a task needs a decision only a human can make (product behavior, data deletion, anything outward-facing), stop and ask.
- "Done" means: tests run and pass, the change was exercised once for real, the reviewer subagent found nothing blocking.

## Known traps
Add a line here every time an agent gets something wrong because it didn't know a fact about this codebase. This section is the cheapest quality improvement there is.

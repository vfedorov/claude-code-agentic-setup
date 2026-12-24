---
name: collection-run
description: Run a long multi-provider collection job (many questions x many AI assistants or APIs), then analyze it. Use when the user asks to "collect answers", "re-run the measurement" or "compare providers".
---

# Multi-provider collection with outcome checks

## Why this skill exists

The first time I ran a big collection, one provider failed every single request with a TLS error. The pipeline recorded 60 "extract failed" rows and the report quietly showed that provider at zero. Nothing was wrong with extraction; the provider was dead. The fix was not a retry - it was a check that runs **before** analysis and refuses to continue while it can't explain the data.

## Hard rules

- Jobs go through the queue (Postgres table with `attempts`, `max_attempts`, `locked_by`, `locked_at`). A worker that dies leaves a lock; the reclaimer frees locks older than the timeout. Never run collection as one long script without the queue.
- Each repeat of a question is its own job. Answers from LLMs float between runs; compare runs, not single answers.
- **Collection-outcome check before analysis**: per provider, count `ok / empty / error` and group errors by type. If a provider is above the error threshold, stop and report it by name ("provider X: 60/60 TLS errors") instead of producing a report.
- Structured outputs for extraction (JSON schema), and the extraction result keeps a pointer to the raw answer, so any number in the report can be traced back.

## Run order

1. Create the run: questions x providers x repeats => jobs.
2. Start workers (one per provider is enough; providers rate-limit differently).
3. Watch: queue depth, oldest locked job, errors by type. Do not poll in a tight loop.
4. Outcome check (above). Fix or exclude dead providers explicitly, with the reason written into the run.
5. Extract, aggregate, report. The report states which providers were excluded and why.

## Done means

- Every job is `done` or `failed` with an error type - none stuck in `running`.
- The outcome check passed or its exclusions are recorded.
- Numbers in the report match a fresh query over the stored rows.

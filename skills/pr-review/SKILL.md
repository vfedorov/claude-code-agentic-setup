---
name: pr-review
description: Review a diff or pull request the way a senior engineer would. Use after an agent (or a person) finishes a change, before merge.
---

# Review checklist

Read the diff, not the description. For each finding give: file:line, what breaks, a concrete input or state that triggers it, severity.

## Order

1. **Does it do what the ticket asked?** Run it or its tests. "Tests pass" is not enough if the tests don't touch the changed path.
2. **Correctness**: edge cases (empty, null, very large, concurrent), error paths, off-by-one, timezones, money as floats.
3. **Security**: user input reaching SQL, HTML, shell or file paths; secrets in code or logs; auth checks on every new endpoint.
4. **Data**: migrations reversible, no unbounded queries, indexes for new filters, N+1 in loops.
5. **Code that only passes the tests**: hard-coded expected values, mocks that assert nothing, catch-all blocks that swallow errors, retries hiding a real failure.
6. **Simplicity**: could this be half the size? Duplicated logic that already exists elsewhere?

## Severity

- **Block**: data loss, security hole, wrong result for real users.
- **Fix before merge**: bug in a less common path, missing test for new logic.
- **Note**: naming, structure, small cleanups - optional.

## Output

Findings ranked most severe first. If nothing survives verification, say so plainly - an empty review is a valid result.

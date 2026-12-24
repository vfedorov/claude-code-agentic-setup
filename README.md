# How I build with agents

This is a cleaned-up slice of the setup I use every day with [Claude Code](https://docs.anthropic.com/en/docs/claude-code): skills, a review subagent, hooks and one of the small tools my agents use. Client names, credentials and personal data are removed; the structure and the rules are the real ones.

## The short version

- **Several agents at once.** I usually have 2-4 Claude Code sessions running in parallel on independent tasks: one implementing, one researching or collecting data, one reviewing. Each gets its own git worktree or its own browser window, so they never step on each other.
- **Skills instead of long prompts.** Anything I do more than twice becomes a skill: a `SKILL.md` with the run order, hard rules and known gotchas, plus scripts in `scripts/`. When an agent gets something wrong, I fix the skill, not just the output. The skill gets better every run.
- **Rules and checks, not hope.** Every skill has a "hard rules" section (what the agent must never do) and a verification step (what "done" looks like, checked against real output - a confirmation page, a test run, a screenshot). An agent may not report success without that evidence.
- **I review like a lead reviews a team.** Agent output goes through a review subagent first (`agents/reviewer.md`), then through me. I read the diff, not the summary.

## What it did for a team

At Route4Me I rolled this out for my team of 8-10 developers: shared context files that describe the codebase and its conventions, skills for recurring tasks, MCP servers for our tools, and review rules so agent output is checked the same way a senior checks a pull request. Small tasks now ship about 60% faster, medium and large ones about 30% faster.

## Where agents fail, and what I change

Most agent failures I see are not "the model is dumb". They are one of three things:

| Cause | Example | Fix |
|---|---|---|
| Missing context | Agent fills a form field by label, but the label is rendered by a custom widget, so nothing sticks | Write the gotcha into the skill ("use native setter + input/change/blur events for this widget") |
| Weak check | A data collection run reported "extract failed" 60 times - the real cause was a TLS error on one provider | Add a collection-outcome check that names dead sources before any analysis starts (`skills/collection-run`) |
| Unclear spec | Agent picks a reasonable but wrong default (salary format, start date) | Put the canonical answers into a reference table the skill reads |

## Layout

```
skills/
  browser-forms/     driving real web forms through Chrome DevTools Protocol
  collection-run/    long-running multi-provider collection with outcome checks
  pr-review/         the checklist my review agent and I both use
agents/
  reviewer.md        review subagent: finds problems, never edits code
hooks/
  settings.example.json   format + typecheck after edits, block secrets in commits
tools/
  cdpx.mjs           small CDP helper the browser skill calls (tabs, eval, fill, click, upload, shot)
CLAUDE.md            the project context template I start every repo with
```

## Pet project this came from

Much of this grew out of a personal project: a multi-agent pipeline that asks ChatGPT, Claude, Gemini and other assistants recommendation questions, extracts which brands they name with structured outputs, and builds reports. It runs on a Postgres job queue with attempt limits and dead-worker reclaim, has about 800 tests, and taught me most of the "weak check" lessons above.

- Vladimir Fedorov, [LinkedIn](https://www.linkedin.com/in/vladimir-fedorov-cto)

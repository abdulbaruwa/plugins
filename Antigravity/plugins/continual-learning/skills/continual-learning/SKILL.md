---
name: continual-learning
description: Orchestrate continual learning by delegating Antigravity transcript mining and `AGENTS.md` / `GEMINI.md` updates to `agents-memory-updater`. Use when asked to mine prior conversations, maintain project memory files, or run the continual-learning loop.
---

# Continual Learning

Keep the project's instruction file (`AGENTS.md`, or `GEMINI.md` when the repository uses `GEMINI.md` without `AGENTS.md`) current by delegating the memory update flow to one subagent.

## Trigger

Use when the user asks to mine prior conversations, maintain `AGENTS.md` or `GEMINI.md`, or run the continual-learning loop. The plugin's `Stop` hook also asks for this periodically when enough turns and time have elapsed.

## Workflow

1. Call `invoke_subagent` with `TypeName: "agents-memory-updater"`, `Role: "Project Memory Updater"`, `Model: "inherit"`.
   Pass the current conversation's transcript path (`<appDataDir>/brain/<conversation-id>/.system_generated/logs/transcript.jsonl`), the workspace root, and the index path `.agents/hooks/state/continual-learning-index.json`.
2. Stop calling tools to wait for the subagent's notification, then return the updater result.

## Guardrails

- Keep the parent skill orchestration-only.
- Do not mine transcripts or edit `AGENTS.md` / `GEMINI.md` directly in the parent flow.
- Do not bypass `agents-memory-updater`.

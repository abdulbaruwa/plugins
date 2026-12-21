---
name: ralph-loop
description: Start a Ralph Loop for iterative self-referential development. Use when the user asks to run a ralph loop, start an iterative loop, or wants repeated autonomous iteration on a task until completion.
---

# Ralph Loop

## Trigger

The user wants to start a Ralph loop — an iterative development loop where the same prompt is fed back after every turn and the agent sees its own previous work in the workspace and git history on each iteration.

## Workflow

1. Gather the user's task prompt and optional parameters:
   - `max_iterations` (number, default `0` for unlimited; always recommend setting a safety cap)
   - `completion_promise` (text, or `null` if not set)

2. Write the state file at `.agents/ralph/scratchpad.md` (creating `.agents/ralph/` automatically with `write_file`) using this exact format:

   ```markdown
   ---
   iteration: 1
   max_iterations: <N or 0>
   completion_promise: "<TEXT>" or null
   ---

   <the user's task prompt goes here>
   ```

   Example:
   ```markdown
   ---
   iteration: 1
   max_iterations: 20
   completion_promise: "COMPLETE"
   ---

   Build a REST API for todos with CRUD operations, input validation, and tests.
   ```

3. Confirm to the user that the Ralph loop is active, then begin working on the task immediately.

4. The plugin's `Stop` hook intercepts each normal turn completion (`NO_TOOL_CALL`), checks your transcript for `<promise>TEXT</promise>`, increments `iteration`, and continues the loop with `[Ralph loop iteration N.]` plus the original prompt until the promise is genuinely fulfilled, `max_iterations` is reached, or the user cancels.

## Guardrails

- If a completion promise is set, output `<promise>TEXT</promise>` ONLY when the statement is completely and genuinely true.
- Do not output false promises to escape the loop.
- Always recommend setting `max_iterations` as a safety net.
- Never stage or commit `.agents/ralph/`.
- Quote `completion_promise` in the YAML frontmatter if it contains special characters.

## Output

Confirm the loop is active (prompt, iteration limit, promise if set), then start working on the task immediately.

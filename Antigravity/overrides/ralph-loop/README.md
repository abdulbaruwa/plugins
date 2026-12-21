# Ralph Loop

Iterative self-referential development loops in Antigravity using the Ralph Wiggum technique.

## Components

- **Skills:** `ralph-loop`, `cancel-ralph`, `ralph-loop-help`
- **Hook:** Root `hooks.json` running `node ./hooks/stop-hook.mjs` on `Stop`

## How It Works

1. `ralph-loop` writes `.agents/ralph/scratchpad.md` with your prompt, `max_iterations`, and optional `completion_promise`.
2. At the end of each normal turn (`NO_TOOL_CALL`), `hooks/stop-hook.mjs` inspects the conversation transcript for `<promise>TEXT</promise>`, checks `max_iterations`, increments the counter, and returns `{"decision": "continue", "reason": "..."}` to feed the prompt back.
3. Cancel anytime via `cancel-ralph` (removes `.agents/ralph/`).

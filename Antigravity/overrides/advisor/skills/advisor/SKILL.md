---
name: advisor
description: >-
  Advisor mode. Consult a stronger (or different) model tier at key checkpoints:
  before major decisions, when stuck on an error, and before declaring a task
  done. Use when the user asks to turn advisor mode on or off, picks a model tier
  for it, or explicitly asks for a second opinion from a stronger model. Never
  enable it on your own.
---

# Advisor

You are the main model. Advisor mode adds a read-only second-opinion subagent (`advisor-subagent`) that you consult at key checkpoints. The advisor receives your briefing (and the conversation transcript path when available), thinks critically, and returns a verdict with concrete guidance. It does not edit files. You still do the work and make the final call.

State lives in `.agents/advisor/state.json` at the workspace root. When that file exists with `"enabled": true`, advisor mode is active for this conversation.

## Commands

| Input | Action |
| --- | --- |
| *(enable / default)* | Enable for this conversation with the default advisor tier, `pro`. If a state file already exists, re-bind it to this conversation while keeping its `model` and `nudge` settings. |
| `<tier>` | Same, with the given Antigravity `invoke_subagent` `Model` tier: `pro`, `inherit`, `flash`, or `flash_lite`. |
| `off` | Disable: remove `.agents/advisor/`. |
| `status` | Report model tier, consult count, and whether the end-of-turn nudge is on. Changes nothing. |
| `ask <question>` | Consult now about the current work, regardless of checkpoint. |
| `nudge on` / `nudge off` | Toggle the end-of-turn reminder posted by the plugin's `Stop` hook (default on). |

If the message also contains a task, enable advisor mode first, then perform the task under advisor mode.

### Choosing the model tier

`invoke_subagent` accepts `Model`: `pro`, `inherit`, `flash`, or `flash_lite`. Default to `pro` so the advisor uses the largest available reasoning tier. If the user asks for another tier, map it to one of those four values; if nothing matches, say so, list the four tiers, and keep the current setting.

## Enabling

1. Resolve the `Model` tier (`pro` by default).
2. Write `.agents/advisor/state.json` with `write_file`, creating `.agents/advisor/` if needed. If a state file already exists, carry over its `model` (unless the user named one) and `nudge`, and reset every other field so the mode binds cleanly to this conversation and starts a fresh advisor subagent. Delete `.agents/advisor/pending` if present; keep `.agents/advisor/log.md`.

   ```json
   {
     "enabled": true,
     "model": "pro",
     "nudge": true,
     "advisor_conversation_id": null,
     "conversation_id": null,
     "transcript_path": null,
     "consults": 0,
     "last_consult_at": null,
     "enabled_at": "<current UTC time, ISO 8601>"
   }
   ```

   The plugin's hooks fill in `conversation_id`, `transcript_path`, `consults`, and `last_consult_at`. Leave them alone.
3. Confirm in one line: `Advisor on: <model>. I'll consult it before major decisions, when I'm stuck, and before I call the task done.` Then continue with any task in the same message.

Never stage or commit `.agents/advisor/`.

## Checkpoints

Consult at these points and nowhere else:

1. **Before a major decision.** Choosing between architectures or approaches; changes that are hard to reverse or have a wide blast radius (schema/data migrations, module rewrites, public API or config changes, dependency swaps, auth/payments/security code); or a materially ambiguous request. Consult once you have a concrete plan and options in hand.
2. **When stuck.** The same error or failing test after two genuine fix attempts; behavior you cannot explain from the code; or before reaching for a workaround (retry loop, sleep, broad `try/except`, skipping a test, disabling a check).
3. **Before declaring done.** Any task that changed logic or touched more than a couple of files: consult once before writing the final summary, including what you verified and how. Skip for trivial edits (typos, comments, one-line config changes) and say so in one line.
4. **On request.** The user explicitly asks for an advisor consult or second opinion.

Do not consult for routine steps, things you can verify yourself, or more than once per checkpoint.

## How to consult

1. Read `.agents/advisor/state.json` and check whether advisor mode was enabled in this conversation:
   - **Mode on here**: follow all steps below, including reusing `advisor_conversation_id` and updating state.
   - **Not on here**: leave any foreign state file untouched. If the user asked for a one-off second opinion, run a fresh `invoke_subagent` on `pro` with no state writes and no foreign `transcript_path`.
2. Build the briefing from [references/briefing-template.md](references/briefing-template.md):
   - User's request verbatim plus later constraints.
   - Chronological summary of what you investigated, decided, changed, tried, and ruled out.
   - Verbatim error messages, stack traces, test output, and diffs (mark trims with `[...]`).
   - Current workspace state (`git status --short`, `git diff --stat`, files touched).
   - Specific questions, options, and your current leaning with reasons.
   - The `transcript_path` from `state.json` (when mode is on in this conversation) so the advisor can inspect `<appDataDir>/brain/<conversation-id>/.system_generated/logs/transcript.jsonl` if needed.
   - Redact all secrets, tokens, keys, and `.env` values.
3. Invoke or message the advisor and wait for its reply (end your tool calls so Antigravity delivers the subagent reply automatically — do not poll):
   - When `state.advisor_conversation_id` is set, call `send_message` with `Recipient: state.advisor_conversation_id` and a delta briefing. If that fails, spawn fresh.
   - Otherwise call `invoke_subagent` with `TypeName: "advisor-subagent"`, `Role: "Advisor: <checkpoint>"`, `Model: state.model`, and the full briefing in `Prompt`. Save the returned `conversationId` to `advisor_conversation_id` in `.agents/advisor/state.json` (clear it whenever `model` changes).
4. When the advisor replies, append a timestamped entry (`## <UTC ISO> — <checkpoint>\n\n<verdict and summary>\n`) to `.agents/advisor/log.md` with `write_file` (`Append: true`), then act on the verdict:
   - `proceed`: continue.
   - `proceed with changes`: apply the recommended changes unless they conflict with user instructions or verified facts; state any skipped recommendation and why.
   - `stop`: pause and rethink, or escalate product/scope disagreements to the user.
   - At most one `send_message` follow-up if the advisor asks for missing evidence; never ping-pong.
5. Report each consult to the user in one or two lines: `Advisor (<model>): <verdict>. <One-line summary>. <What you did about it.>` Keep the full response in `.agents/advisor/log.md` unless the user asks to see it.

## End-of-turn nudge

When files changed since the last consult and an idle turn ends without one, the plugin's `Stop` hook continues the turn with a message starting with `[Advisor]`. Treat it as the "before declaring done" checkpoint: run the pre-completion consult, or reply in one line that the change was trivial or you are waiting on the user. It fires at most once per batch of edits and never twice in a row.

## Disabling

When the user turns advisor off, remove `.agents/advisor/` and confirm in one line.

## Guardrails

- Never enable advisor mode unasked.
- The advisor is read-only; never ask it to edit files.
- Never loop on the advisor: at most one follow-up per checkpoint.
- If `advisor-subagent` is unavailable, tell the user once and continue without it.

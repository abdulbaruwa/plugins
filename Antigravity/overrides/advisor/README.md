# Advisor

Consult a stronger, read-only model tier (`advisor-subagent`) at key checkpoints: before major decisions, when stuck on an error, and before declaring a task done.

## Components

- **Skill:** `skills/advisor/SKILL.md` (with `references/briefing-template.md`)
- **Subagent:** `agents/advisor-subagent.md` (read-only: `read_file`, `run_command`, `manage_task`, `search_web`)
- **Hooks:** Root `hooks.json` running Node.js scripts in `hooks/`:
  - `PostToolUse` (`edit_file|write_file`): marks `.agents/advisor/pending`
  - `PostToolUse` (`invoke_subagent`): records `advisor-subagent` consults and clears `pending`
  - `Stop`: posts a one-time pre-completion nudge when files changed without a consult

## Usage

Ask Antigravity to enable advisor mode (for example: "Turn advisor mode on", "Enable advisor with pro", "Ask advisor whether we should split this module", "Turn advisor off"). State and consult logs live in `.agents/advisor/` (keep untracked in git).

# Continual Learning

Incremental transcript-driven memory updates for `AGENTS.md` (or `GEMINI.md`) using concise, high-signal bullet points.

## Components

- **Skill:** `skills/continual-learning/SKILL.md`
- **Subagent:** `agents/agents-memory-updater.md`
- **Hook:** Root `hooks.json` running `node ./hooks/continual-learning-stop.mjs` on `Stop`

## Configuration

Cadence is configurable via environment variables:
- `CONTINUAL_LEARNING_MIN_TURNS` (default `10`)
- `CONTINUAL_LEARNING_MIN_MINUTES` (default `120`)
- `CONTINUAL_LEARNING_TRIAL_MODE` (`true`/`1` enables faster trial cadence: `3` turns / `15` minutes for 24 hours)

Cadence state lives in `$PLUGIN_DATA/state/` (falling back to `.agents/hooks/state/continual-learning.json`), and the transcript index lives in `.agents/hooks/state/continual-learning-index.json`.

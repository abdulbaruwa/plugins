# Antigravity port

Native Google Antigravity versions of the **17** first-party workflow plugins in this repository: **106** skills, **14** subagents, native `rules/AGENTS.md` rules, and **3** lifecycle hook bundles.

> [!IMPORTANT]
> Everything in `plugins/`, `plugins.json`, and this README is generated. To change a plugin, edit [`scripts/port.config.mjs`](scripts/port.config.mjs) or add a file under [`overrides/<plugin>/`](overrides/), then rebuild.

## Install

### Option 1: Register all plugins via `plugins.json`

Add an `inherits` entry to `~/.gemini/config/plugins.json` (global) or `.agents/plugins.json` (workspace) pointing to this repository's [`Antigravity/plugins.json`](plugins.json):

```json
{
  "inherits": [
    {
      "path": "/absolute/path/to/plugins/Antigravity/plugins.json",
      "include_only": ["pstack", "thermos", "cursor-team-kit"]
    }
  ]
}
```

Omit `include_only` to load all 17 plugins, or use `exclude` to skip specific ones. Because `Antigravity/plugins.json` uses a relative path (`Antigravity/plugins`), it also works directly if you inherit it from inside a checkout of this repository; for global use from other workspaces, either point an `entries` path at `/absolute/path/to/plugins/Antigravity/plugins` or copy individual plugins below.

### Option 2: Install selected plugins directly

Copy or symlink any plugin directory from `Antigravity/plugins/<name>/` into your global or workspace plugins folder:

```bash
cp -R Antigravity/plugins/pstack ~/.gemini/config/plugins/pstack
```

Antigravity discovers plugins in `~/.gemini/config/plugins/` (machine-local) and `.agents/plugins/` (project-scoped) automatically; skills and rules take effect on the next turn, and you can toggle plugins on/off in the Plugins Manager.

> [!NOTE]
> `cursor-team-kit` and `pr-review-canvas` both ship a `pr-review-canvas` skill, and `cursor-team-kit` and `thermos` both ship a `thermo-nuclear-code-quality-review` skill. Install only the plugins you intend to use.

## Rebuild and validate

```bash
node Antigravity/scripts/build.mjs
```

Requires only Node.js 20+. The build writes into a staging directory first and swaps output atomically only when every patch, rewrite, and relative link succeeds.

| Command | What it does |
| --- | --- |
| `node Antigravity/scripts/build.mjs` | Regenerate `Antigravity/plugins/`, `Antigravity/plugins.json`, and `Antigravity/README.md`. |
| `node Antigravity/scripts/build.mjs --check` | Read-only. Exits 1 if committed output is stale or an upstream file behind `overrides/` changed since `--lock`. |
| `node Antigravity/scripts/build.mjs --lock` | Rebuild and record SHA-256 locks for upstream files behind `overrides/`. |
| `node Antigravity/scripts/build.mjs --validate` | Read-only. Validate every generated `plugin.json`, `SKILL.md`, agent, rule, and root `hooks.json` against Antigravity's schemas. |
| `node Antigravity/scripts/build.mjs --residuals` | Read-only. List lines in generated files that still mention Cursor, Grok, `.cursor/`, or Cursor-only tool parameters. |
| `node --test Antigravity/scripts/test_port.mjs` | Run unit and integration tests for generated plugins and native Antigravity hook scripts. |

## How the port maps Cursor to Antigravity

| Cursor | Antigravity |
| --- | --- |
| `.cursor-plugin/plugin.json` | Root `plugin.json` (only Antigravity-recognized fields; relative `logo`; version `+antigravity.<hash>`) |
| `.cursor-plugin/marketplace.json` | `Antigravity/plugins.json` (`entries` registry) + standalone folders under `Antigravity/plugins/` |
| `skills/<name>/SKILL.md` | `skills/<name>/SKILL.md` (`name` matches folder name, non-empty `description`, Cursor-only keys stripped) |
| `rules/*.mdc` (`alwaysApply: true`) | Native `rules/AGENTS.md` (plain Markdown, always active while the plugin is enabled, ≤ 24 KB) |
| `rules/*.mdc` (`globs` / `description`) | `rules/<name>.md` with `trigger: glob` or `trigger: model_decision` |
| `agents/<name>.md` (`model`, `readonly`, `is_background`) | Native `agents/<name>.md` with `subagent: true`, `mainAgent: false`, and explicit Antigravity `tools: [...]` |
| `hooks/hooks.json` (`afterFileEdit`, `stop`, `followup_message`) | Root `hooks.json` (`PostToolUse`, `Stop` with `{"decision": "continue", "reason": "..."}`, camelCase stdin, Node.js scripts) |
| `Task` tool, `AskQuestion`, `subagent_type: "explore"` / `"generalPurpose"` | `invoke_subagent`, `ask_question`, `TypeName: "research"` / `"self"` |
| Task `resume`, `environment: "cloud"` | `send_message`, `Workspace: "share"` / `"branch"` |
| Cursor `/loop` | Antigravity `schedule` tool (`/schedule`) |
| `.cursor/rules/`, `.cursor/skills/`, `~/.cursor/plugins/` | `.agents/rules/`, `.agents/skills/`, `GEMINI.md`/`AGENTS.md`, `~/.gemini/config/plugins/` |
| `~/.cursor/projects/<slug>/agent-transcripts/` | `<appDataDir>/brain/<conversation-id>/.system_generated/logs/transcript.jsonl` |
| Canvas skills | Self-contained HTML pages (plus optional `generative_ui`) |
| `CHANGELOG.md` | Copied unchanged (upstream history) |

## Workflow plugins

| Plugin | Skills | Agents | Rules | Hooks | Changes from Cursor |
| --- | ---: | ---: | ---: | :---: | --- |
| [Teaching](plugins/teaching/) | 2 | 0 | 0 | — | Rewrites `Ask user tool` references to Antigravity's `ask_question` tool. |
| [Continual Learning](plugins/continual-learning/) | 1 | 1 | 0 | Yes | Root `hooks.json` runs a Node.js `Stop` hook (`./hooks/continual-learning-stop.mjs`) using Antigravity's camelCase stdin payload (`transcriptPath`, `continuationActive`, `terminationReason`) and `PLUGIN_DATA` cadence state. Mines Antigravity transcripts (`<appDataDir>/brain/<conversation-id>/.system_generated/logs/transcript.jsonl`) and updates `AGENTS.md` (or `GEMINI.md` when the repo uses `GEMINI.md` without `AGENTS.md`). |
| [Cursor Team Kit](plugins/cursor-team-kit/) | 18 | 2 | 1 | — | Always-apply rules (`no-inline-imports`, `typescript-exhaustive-switch`) are consolidated directly into Antigravity's native `rules/AGENTS.md` (loaded automatically whenever the plugin is enabled). `pr-review-canvas` uses an isolated run directory, accurate visible diffs, and a self-contained HTML artifact preview instead of Cursor's in-app Canvas. `workflow-from-chats` reads Antigravity transcripts under `<appDataDir>/brain/<conversation-id>/.system_generated/logs/transcript.jsonl`, and `loop-on-ci` uses `run_command` backgrounding with `NotificationTimeoutSeconds`. |
| [Thermos](plugins/thermos/) | 3 | 2 | 0 | — | Subagent calls use Antigravity's `invoke_subagent` (`TypeName: "thermo-nuclear-review-subagent"` and `"thermo-nuclear-code-quality-review-subagent"`). Both review subagents use Antigravity native frontmatter with read-only shell tool grants (`read_file`, `run_command`, `manage_task`, `search_web`). |
| [Create Plugin](plugins/create-plugin/) | 2 | 1 | 1 | — | Rewritten to scaffold and validate native Antigravity plugins (root `plugin.json`, `skills/*/SKILL.md`, `agents/*.md`, `rules/AGENTS.md`, root `hooks.json`, `mcp_config.json`, and `plugins.json`). |
| [Ralph Loop](plugins/ralph-loop/) | 3 | 0 | 0 | Yes | Root `hooks.json` uses a single Node.js `Stop` hook (`./hooks/stop-hook.mjs`) that inspects `transcriptPath` directly for `<promise>TEXT</promise>` and returns Antigravity's `{"decision": "continue", "reason": "..."}` contract. State lives in `.agents/ralph/scratchpad.md`. Safely halts on user cancellation (`USER_CANCELED`), errors (`ERROR`), or iteration caps. |
| [Agent Compatibility](plugins/agent-compatibility/) | 1 | 4 | 0 | — | Review agents use Antigravity native frontmatter (`subagent: true`, `mainAgent: false`, read-only shell tool grant: `read_file`, `run_command`, `manage_task`, `search_web`). The published scanner checks Cursor files (`.cursor/rules`, `.cursor/mcp.json`); `compatibility-scan-review` treats `GEMINI.md`, `AGENTS.md`, `.agents/rules/`, `.agents/skills/`, `.agents/plugins/`, and `mcp_config.json` as Antigravity equivalents. |
| [CLI for Agents](plugins/cli-for-agent/) | 1 | 0 | 0 | — | Ported as-is into a native Antigravity plugin (`plugin.json` + `skills/cli-for-agents/SKILL.md`). |
| [PR Review Canvas](plugins/pr-review-canvas/) | 1 | 0 | 0 | — | Renders a self-contained HTML review page in an isolated run directory with accurate visible diffs and a task-owned loopback preview server. |
| [Docs Canvas](plugins/docs-canvas/) | 1 | 0 | 0 | — | Renders a self-contained HTML page (or inline widget via `generative_ui`) instead of a Cursor Canvas. The skill is still a placeholder upstream. |
| [Cursor SDK](plugins/cursor-sdk/) | 1 | 0 | 0 | — | Unchanged skill body: teaches the `@cursor/sdk` TypeScript SDK (requires a Cursor API key). Packaged as a native Antigravity plugin. |
| [Origin Apps](plugins/origin-apps/) | 2 | 0 | 0 | — | Unchanged skill bodies: teaches the Cursor Origin API. Packaged as a native Antigravity plugin. |
| [Orchestrate](plugins/orchestrate/) | 1 | 0 | 0 | — | Unchanged `@cursor/sdk` cloud-dispatcher workflow: from Antigravity you act as the local dispatcher kicking off Cursor cloud planners through `@cursor/sdk`. Requires a Cursor account billed for cloud agents, `CURSOR_API_KEY`, `bun` on `PATH`, and `bun install` in `skills/orchestrate/scripts/`. Also install `cursor-sdk`. |
| [pstack](plugins/pstack/) | 59 | 2 | 0 | — | Model roles map to Antigravity's `invoke_subagent` `Model` tiers (`inherit`, `pro`, `flash`, `flash_lite`). `setup-pstack` writes `~/.gemini/config/rules/pstack-models.md`. Cursor cloud subagents map to Antigravity local subagents with `Workspace: "share"` or `"branch"`, `resume` maps to `send_message`, `AskQuestion` maps to `ask_question`, and `/loop` maps to `schedule` (`/schedule`). Leaves out the Cursor Automations pack (`automations/benny`) and `make-bot-ui` (Grok Bot webhooks); includes a native Antigravity adapter at `docs/harness/antigravity.md`. |
| [dyl-stack](plugins/dyl-stack/) | 5 | 1 | 0 | — | Subagent calls use Antigravity's `invoke_subagent` (`TypeName: "dyl-agent"`, `thermo-nuclear-review-subagent`, etc.) and `send_message` for continuations. Repo guidance reads `GEMINI.md`/`AGENTS.md` and `.agents/rules/`/`.cursor/rules/`. Deep reviews use a read-only `self` bug-hunting subagent in place of Cursor's Bugbot. Builds on `pstack`, `thermos`, and `cursor-team-kit`. `build-figma` pairs with Antigravity's Figma Marketplace plugin (`antigravity-plugins-partners/plugin/figma`). |
| [Grok Voice](plugins/grok-voice/) | 4 | 0 | 0 | — | Unchanged skill bodies: adds xAI Grok voice APIs to your app (Grok is the product being integrated). Packaged as a native Antigravity plugin. |
| [Advisor](plugins/advisor/) | 1 | 1 | 0 | Yes | Hooks rewritten in Node.js for Antigravity's root `hooks.json` contract (`PostToolUse` on `edit_file\|write_file` and `invoke_subagent`, plus `Stop` returning `{"decision": "continue"}`). No `jq` dependency. Consults `advisor-subagent` via `invoke_subagent` (default `Model: "pro"`, read-only tools) and continues existing sessions with `send_message`. State lives in `.agents/advisor/`. |

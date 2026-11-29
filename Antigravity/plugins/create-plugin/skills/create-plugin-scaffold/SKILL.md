---
name: create-plugin-scaffold
description: Create a new Google Antigravity plugin scaffold with a valid root plugin.json, component directories, and optional plugins.json registration. Use when starting a new Antigravity plugin or adding a plugin to a multi-plugin repository.
---

# Create plugin scaffold

## Trigger

You need to create a new Google Antigravity plugin from scratch and make it ready for local use, team sharing, or distribution.

## Required Inputs

- Plugin name (lowercase kebab-case, globally unique)
- Plugin purpose and target users
- Component set to include (`skills`, `agents`, `rules`, `hooks`, `mcp_config`, `assets/logo`)
- Target location (`~/.gemini/config/plugins/<name>/`, `.agents/plugins/<name>/`, or a source repository)

## Output Locations

- **Personal / machine-local:** `~/.gemini/config/plugins/<plugin-name>/` (auto-discovered in every workspace on the next turn)
- **Workspace / team-shared (VCS):** `.agents/plugins/<plugin-name>/` (auto-discovered by everyone who clones the repo)
- **Multi-plugin repository:** `<repo>/plugins/<plugin-name>/` registered via a `plugins.json` file with `entries`

## Workflow

1. Validate the plugin name: lowercase kebab-case (`^[a-z0-9]+(-[a-z0-9]+)*$`). Check existing plugins so it does not collide in Antigravity's global plugin namespace.
2. Create only the files and subdirectories the plugin actually uses:

   ```text
   <plugin-name>/
   ├── plugin.json             # required
   ├── README.md               # user-facing docs (not read by the agent)
   ├── LICENSE                 # optional
   ├── mcp_config.json         # optional: {"mcpServers": {...}}
   ├── hooks.json              # optional: must be at plugin root
   ├── assets/logo.svg         # optional
   ├── skills/<skill>/SKILL.md # optional
   ├── agents/<agent>.md       # optional
   └── rules/AGENTS.md         # optional (plain markdown, always-on)
   ```

3. Write `plugin.json` using only Antigravity-supported top-level fields (unknown fields are silently discarded):

   ```json
   {
     "name": "<plugin-name>",
     "displayName": "<Human Readable Title>",
     "version": "1.0.0",
     "description": "<One or two sentences explaining what the plugin does and who it is for.>",
     "logo": "assets/logo.svg",
     "suggestedPrompts": [
       "<Starter prompt 1>",
       "<Starter prompt 2>",
       "<Starter prompt 3>"
     ]
   }
   ```

   Optional fields: `author` (string or `{"name": "...", "url": "https://..."}`), `homepage` (`https://...`), `repository` (`https://...` or `{"type": "git", "url": "https://..."}`), `disabled` (boolean).

4. Create component files using native Antigravity schemas:
   - **Skills (`skills/<skill>/SKILL.md`):** YAML frontmatter with `name` equal to `<skill>` and a crisp, trigger-oriented `description`. Put bulky docs in `references/` and helpers in `scripts/`.
   - **Agents (`agents/<agent>.md`):** YAML frontmatter with `name`, `description`, `subagent: true`, `mainAgent: false`, and an explicit `tools` list (e.g., `[read_file, edit_file, write_file, run_command, manage_task, search_web]` or `[read_file, search_web]` for read-only). Do not clash with built-in names (`self`, `browser`, `research`, `image-generator`).
   - **Rules (`rules/AGENTS.md` or `rules/<name>.md`):** Prefer `rules/AGENTS.md` (plain Markdown, no frontmatter, always active when plugin is enabled). For scoped rules, use `rules/<name>.md` with `trigger: glob` + comma-separated `globs`, or `trigger: model_decision` + `description`. Keep each rule ≤ 24,000 bytes.
   - **Hooks (`hooks.json` at plugin root):** Top-level map of `<hook-name>` → `{SessionStart?, PreToolUse?, PostToolUse?, PreInvocation?, PostInvocation?, Stop?}`. `PreToolUse`/`PostToolUse` group handlers under `{matcher, hooks: [...]}`; all other events take a flat array of handlers. Commands run with cwd = plugin root (so use `./hooks/<script>`), receive camelCase JSON on stdin, and print JSON on stdout.
   - **MCP (`mcp_config.json` at plugin root):** `{"mcpServers": {...}}` using Stdio (`command`, `args`, `env`, `cwd`) or Streamable HTTP (`url`, `headers`). Prefix server names with the plugin name to avoid global collisions, and declare any `${VAR}` placeholders in the server's `variables` array.

5. If adding to a multi-plugin repository, ensure its `plugins.json` includes an `entries` path covering the parent `plugins/` directory.
6. Verify that all JSON files parse cleanly, all referenced scripts/logos exist, and all `SKILL.md` / agent / rule contracts pass.

## Guardrails

- Keep one coherent purpose per plugin.
- Never place `hooks.json` under `hooks/hooks.json` for a native plugin.
- Never reference files that do not exist.
- Never hand-edit `~/.gemini/config/config.json`; let the user toggle plugins via `[<name>](customization://<dir>)` in the UI.

## Output

- Created file tree with full path
- Final `plugin.json`
- Verification results
- How to load or manage it in Antigravity

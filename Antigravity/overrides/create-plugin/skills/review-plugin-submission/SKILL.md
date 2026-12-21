---
name: review-plugin-submission
description: Audit a Google Antigravity plugin for correctness and distribution readiness. Use when validating root plugin.json manifests, skills, subagents, rules, root hooks.json, and mcp_config.json before shipping.
---

# Review plugin submission

## Trigger

An Antigravity plugin is implemented and needs a thorough quality audit before sharing or publishing.

## Workflow

1. **Verify root manifest (`plugin.json`):**
   - `plugin.json` sits directly at the plugin root and parses as valid JSON/JSONC.
   - `name` is valid lowercase kebab-case and unique.
   - `description` clearly explains what the plugin does and when to use it.
   - Only supported top-level fields are used (`name`, `displayName`, `version`, `description`, `logo`, `suggestedPrompts`, `author`, `homepage`, `repository`, `disabled`).
   - If `logo` is set, it is a relative path (not a URL or absolute path), ends in `.png`/`.svg`/`.jpg`/`.jpeg`/`.webp`, and the file exists.
   - Any `homepage`, `repository`, or `author.url` starts with `https://`.

2. **Verify skills (`skills/*/SKILL.md`):**
   - Every skill folder contains `SKILL.md` with YAML frontmatter.
   - `name` matches the directory name exactly and `description` is non-empty.
   - Relative links to `scripts/`, `references/`, `examples/`, and `resources/` resolve to real files.

3. **Verify subagents (`agents/*.md`):**
   - Frontmatter sets `name`, `description`, `subagent: true`, `mainAgent: false`, and an explicit Antigravity `tools` list.
   - No clashes with built-in subagent names (`self`, `browser`, `research`, `image-generator`).
   - Read-only agents exclude `edit_file` and `write_file`.

4. **Verify rules (`rules/*.md`):**
   - Each rule file is ≤ 24,000 bytes.
   - `rules/AGENTS.md` / `rules/GEMINI.md` has no frontmatter; scoped `rules/<name>.md` files declare a valid `trigger` (`always_on`, `glob`, `model_decision`, or `manual`).

5. **Verify hooks (`hooks.json`):**
   - Placed directly at the plugin root (flag `hooks/hooks.json` as a blocking bug for native plugins).
   - Top-level map of named hooks (not wrapped in `{"hooks": ...}`).
   - Event names are valid (`SessionStart`, `PreToolUse`, `PostToolUse`, `PreInvocation`, `PostInvocation`, `Stop`).
   - `PreToolUse`/`PostToolUse` use `{matcher, hooks}` groups with Antigravity tool names (`run_command`, `edit_file`, `write_file`, `read_file`, `invoke_subagent`, etc.); other events use flat arrays.
   - Referenced scripts exist, pass syntax checks, read camelCase stdin, and output valid JSON on stdout.

6. **Verify MCP servers (`mcp_config.json`):**
   - Uses `mcpServers` map with Stdio or Streamable HTTP (`url`, not legacy `/sse`).
   - Server names are prefixed to prevent global collisions.
   - Any `${VAR}` placeholders are declared in `variables` (no unexpanded OS env assumptions).

7. **Verify documentation (`README.md`):**
   - Clearly documents purpose, components, and installation (`~/.gemini/config/plugins/<name>/`, `.agents/plugins/<name>/`, or `plugins.json`).

## Output

- Pass/fail report by section
- Prioritized list of blocking errors and warnings
- Final readiness recommendation

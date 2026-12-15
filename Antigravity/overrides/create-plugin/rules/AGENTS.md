# Antigravity plugin quality gates

When creating or editing Antigravity plugins:

1. Place `plugin.json` directly at the plugin root (`<plugin>/plugin.json`) and include a valid unique lowercase kebab-case `name` and honest `description`. Use only supported top-level manifest keys (`name`, `displayName`, `version`, `description`, `logo`, `suggestedPrompts`, `author`, `homepage`, `repository`, `disabled`).
2. Keep paths relative and inside the plugin directory (no absolute paths, no `..` traversal). `logo` must be a relative path (e.g., `assets/logo.svg`) ending in `.png`, `.svg`, `.jpg`, `.jpeg`, or `.webp`.
3. Place `hooks.json` and `mcp_config.json` directly at the plugin root (Antigravity does not load `hooks/hooks.json` for native plugins).
4. Ensure every `skills/<skill>/SKILL.md` has YAML frontmatter with `name` matching the folder name and a non-empty `description`.
5. Ensure every `agents/<agent>.md` sets `name`, `description`, `subagent: true`, `mainAgent: false`, and an explicit Antigravity `tools` list.
6. Keep plugin rules under 24,000 bytes; use plain Markdown without frontmatter for `rules/AGENTS.md`.
7. Keep one coherent purpose per plugin and document installation and components in `README.md`.

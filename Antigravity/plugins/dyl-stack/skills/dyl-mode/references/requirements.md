# Requirements

dyl-stack layers on other plugins. Check the ones your skill needs before any work. If one is missing, stop, name it, and tell the user to install the `<name>` plugin from `Antigravity/plugins/<name>/` (copy to `~/.gemini/config/plugins/<name>/` or register `Antigravity/plugins.json`). Do not improvise the missing piece.

| Plugin | Installed when | Reach its files |
|---|---|---|
| `pstack` | `setup-pstack` is in your skill list | Most pstack skills are slash-only and hidden from the list. They sit beside `setup-pstack` inside the installed `pstack` plugin: `<pstack root>/skills/poteto-mode/SKILL.md`, `<pstack root>/skills/poteto-mode/playbooks/<name>.md`, `<pstack root>/skills/principle-<name>/SKILL.md`, `<pstack root>/skills/bro/SKILL.md`, `<pstack root>/skills/unslop/SKILL.md`. |
| `cursor-team-kit` | `control-ui`, `verify-this`, and `deslop` are in your skill list | Read their listed `SKILL.md` paths with `read_file`. |
| `thermos` | `thermo-nuclear-review-subagent` and `thermo-nuclear-code-quality-review-subagent` are available subagent types | Launch them by subagent type. |
| `figma` (`antigravity-plugins-partners/plugin/figma` from the Antigravity Marketplace) | a Figma design-to-code skill is in your skill list and a Figma MCP tool call succeeds | Read its listed `SKILL.md` path with `read_file`. |

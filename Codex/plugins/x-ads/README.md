# X Ads for Codex

Community adaptation of `third_party/x-ads` at upstream version `1.0.1`. Original authors and MIT license are preserved. This is not an official Cursor or OpenAI distribution.

Manage ad campaigns, create ads, track conversions, and pull performance stats.

Credentials, OAuth client registration, or tenant URL require Codex-native setup. No placeholder MCP connection is enabled.

Packaged skills: `$setup-x-ads`.

## Scope and proof

Credentials, OAuth client registration, or tenant URL require Codex-native setup. No placeholder MCP connection is enabled.

Package validation and client discovery establish structure and readable components. Installation, end-to-end skill decisions, SDK execution, authentication, and live provider operations need separate acceptance checks.

## Installation

Register the standalone marketplace from a clone of this repository with `codex plugin marketplace add <repository-path>/Codex`, then install this package:

```sh
codex plugin add x-ads@cursor-plugins-codex
```

Use the installed skill catalog to invoke a packaged skill, such as `$x-ads:setup-x-ads`. Full names avoid collisions with skills from other plugins.

Run `$x-ads:setup-x-ads` to complete the provider configuration. The bundled `references/upstream-mcp.json` is evidence, not an enabled connection; credentials belong in supported native client configuration.

## Current source qualification

Replace media.write with media in source/provenance/native examples when needed. Keep manual native client/redirect qualification and independent authorization from X; do not try Cursor-owned client credentials as a fallback. ads.write/media consent still does not authorize a campaign, budget, upload or irreversible advertising action.

Media upload authorization uses the scope `media`, not `media.write`. Read-only defaults and per-action approval remain; request a write/media scope only for an authorized task after native registration is qualified.

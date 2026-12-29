# X for Codex

Community adaptation of `third_party/x` at upstream version `2.11.4`. Original authors and MIT license are preserved. This is not an official Cursor or OpenAI distribution.

Search and read X, and use supported account tools. Posting is opt-in: it requires a native connection with `tweet.write`, the actual posting tool, and approval for each exact post.

Credentials, OAuth client registration, or tenant URL require Codex-native setup. No placeholder MCP connection is enabled.

Packaged skills: `$setup-x`, `$x-api-mcp-guide`.

## Scope and proof

Credentials, OAuth client registration, or tenant URL require Codex-native setup. No placeholder MCP connection is enabled.

Package validation and client discovery establish structure and readable components. Installation, end-to-end skill decisions, SDK execution, authentication, and live provider operations need separate acceptance checks.

## Installation

Register the standalone marketplace from a clone of this repository with `codex plugin marketplace add <repository-path>/Codex`, then install this package:

```sh
codex plugin add x@cursor-plugins-codex
```

Use the installed skill catalog to invoke a packaged skill, such as `$x:setup-x`. Full names avoid collisions with skills from other plugins.

Run `$x:setup-x` to complete the provider configuration. The bundled `references/upstream-mcp.json` is evidence, not an enabled connection; credentials belong in supported native client configuration.

The 2.11.2 send-metadata update applies only to a supported native encrypted-payload facility and actual tool schema. Grok helper maintenance is reviewed as inapplicable; this package installs no helper or crypto runtime.

## Current source qualification

Replace upstream/provenance media.write scope with media. Keep native read-only consent defaults and explicit feature opt-in/reconnect; granting media does not approve uploads, posting, DMs, calls or spend. Preserve exact-recipient/content approval, uncertain-send nonretry safeguards and supported encryption/xdk_version-only pass-through; no Grok helper/runtime copying.

Media upload authorization uses the scope `media`, not `media.write`. Read-only defaults and per-action approval remain; request a write/media scope only for an authorized task after native registration is qualified.

## Source review, 28 December 2026

Adopt X source 2.11.4. Connected-app public-key metadata must not be silently dropped by a supported native encrypted-payload facility. Preserve complete returned key entries (including connected_apps) and facility-supplied conversation-key body fields only where actual native tools/schemas support them; do not invent keys, enrollment or a helper. Handle connected-app-keys-required, invalid-request/Invalid participant keys and recipient-key-changed as explicit validation/capability failures. Refresh through the supported native facility at most once only when the provider clearly rejected before sending, with the same approved recipient/text and unchanged authority. Ambiguous delivery remains verify/stop, never automatic resend. No encryption bypass, plaintext fallback, manually reconstructed crypto, secret collection, Grok helper clone/reset/venv swap or dependency install is adopted. The upstream helper minimum chatxdk 0.8.4 and corrected import chat_xdk are reviewed as inapplicable native-runtime maintenance. Preserve read-only OAuth defaults, media scope, exact write/content approval, costs, and supplied xdk_version pass-through.

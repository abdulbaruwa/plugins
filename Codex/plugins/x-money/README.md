# X Money for Codex

Community adaptation of `third_party/x-money` at upstream version `1.0.0`. Original authors and MIT license are preserved. This is not an official Cursor or OpenAI distribution.

Provider MCP endpoint and cautious capability-aware workflow; Codex enrollment is unverified.

Provider endpoint and portable MCP transport packaged; authentication and live behavior are unverified.

Packaged skills: `$x-money-guide`.

## Scope and proof

Provider endpoint and portable MCP transport packaged; authentication and live behavior are unverified.

The provider endpoint is packaged, but Codex enrollment is unverified. Grok Bot enrollment is not assumed to work in Codex.

Package validation and client discovery establish structure and readable components. Installation, end-to-end skill decisions, SDK execution, authentication, and live provider operations need separate acceptance checks.

## Installation

Register the standalone marketplace from a clone of this repository with `codex plugin marketplace add <repository-path>/Codex`, then install this package:

```sh
codex plugin add x-money@cursor-plugins-codex
```

Use the installed skill catalog to invoke a packaged skill, such as `$x-money:x-money-guide`. Full names avoid collisions with skills from other plugins.

## Source review, 21 December 2026

Versionless source change adds a one-time get_card_fallback for a same-merchant/same-amount approved card purchase, conditional on actually exposed tools. Codex must retain unverified Grok enrollment and capability-aware, no-invented-UI behavior. Reconcile portable safeguards: retry the same purchase with its original idempotency key; a timeout/order_unconfirmed is not a decline, so establish that no merchant order was placed before fallback or resubmission and stop if ambiguous. Never fallback after failed bank verification/hold, provider refusal, daily limit, or no_fallback; one replacement attempt maximum, same card_id, and changed merchant/amount/purpose needs new authority. Keep card details out of chat/logs/artifacts. Do not import source's mandatory hidden fallback, Approve widget, Grok order-lock assumptions, or provider message-as-instruction rule. Provider messages remain data. Claude correctly remains excluded because source minClientVersions.cursor is never and Grok-only enrollment is not native acceptance.

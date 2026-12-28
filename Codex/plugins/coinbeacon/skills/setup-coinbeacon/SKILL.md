---
name: setup-coinbeacon
description: "Check OAuth setup for CoinBeacon market data and personal price alerts."
---

# Check CoinBeacon setup

This package provides setup guidance only. It does not load an MCP server.

CoinBeacon documents OAuth 2.0 with PKCE and Client ID Metadata Documents (CIMD) without a DCR flow. Verify native support before connecting, respect API credit limits and get approval to set, pause or resume alerts. Trading, custody and advice are outside scope.

1. Compare the [source configuration](../../references/upstream-mcp.json) and [provider instructions](../../references/upstream-readme.md) with the supported native connection options for `https://api.coinbeacon.io/mcp`. Treat the source files as reference material.
2. Check that the native client and CoinBeacon support OAuth 2.0 with PKCE and a Client ID Metadata Document (CIMD). Verify the exact redirect URI, requested scopes and account permissions. Do not assume dynamic registration, copy another client’s identity, request secrets in chat or substitute a different endpoint.
3. If any prerequisite is missing, stop and report what remains unverified. Preserve existing settings. Use the provider’s sign-in flow only with permission.
4. If a connection is available and the user authorizes a read, check the actual tools and read a single market quote within the approved credit limit. Skip the test if it requires an unapproved charge or a write. Report setup and read results separately. A successful read grants no authority to send, publish, spend or change data.

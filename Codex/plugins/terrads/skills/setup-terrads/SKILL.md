---
name: setup-terrads
description: "Check OAuth setup for drafting ad copy and generating image and video ads."
---

# Check Terrads setup

This package provides setup guidance only. It does not load an MCP server.

Terrads describes personal OAuth sign-in without specifying client registration. Verify the native client and callback before connecting. Keep free ad checks separate from paid generation and obtain approval for the copy, video plan, stills and quoted credit cost before spending.

1. Compare the [source configuration](../../references/upstream-mcp.json) and [provider instructions](../../references/upstream-readme.md) with the supported native connection options for `https://mcp.terrads.com/mcp`. Treat the source files as reference material.
2. Ask the provider which OAuth client registration methods it supports for Codex. The published sign-in steps do not specify a registration method. Verify the exact redirect URI, requested scopes and account permissions. Do not assume dynamic registration, copy another client’s identity, request secrets in chat or substitute a different endpoint.
3. If any prerequisite is missing, stop and report what remains unverified. Preserve existing settings. Use the provider’s sign-in flow only with permission.
4. If a connection is available and the user authorizes a read, check the actual tools and list existing brands. Skip the test if it requires an unapproved charge or a write. Report setup and read results separately. A successful read grants no authority to send, publish, spend or change data.

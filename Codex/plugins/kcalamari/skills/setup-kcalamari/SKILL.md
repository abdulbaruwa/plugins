---
name: setup-kcalamari
description: "Check OAuth setup for meal logging, saved foods and nutrition goals."
---

# Check kcalamari setup

This package provides setup guidance only. It does not load an MCP server.

kcalamari documents personal OAuth sign-in but leaves native client registration unspecified. Verify registration and redirects before accessing private food or goal data. Confirm the date and entry before adding a meal to the diary.

1. Compare the [source configuration](../../references/upstream-mcp.json) and [provider instructions](../../references/upstream-readme.md) with the supported native connection options for `https://api.kcalamari.com/mcp`. Treat the source files as reference material.
2. Ask the provider which OAuth client registration methods it supports for Codex. The published sign-in steps do not specify a registration method. Verify the exact redirect URI, requested scopes and account permissions. Do not assume dynamic registration, copy another client’s identity, request secrets in chat or substitute a different endpoint.
3. If any prerequisite is missing, stop and report what remains unverified. Preserve existing settings. Use the provider’s sign-in flow only with permission.
4. If a connection is available and the user authorizes a read, check the actual tools and look up one saved food. Skip the test if it requires an unapproved charge or a write. Report setup and read results separately. A successful read grants no authority to send, publish, spend or change data.

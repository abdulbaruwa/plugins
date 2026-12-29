---
name: setup-helpcenter-io
description: "Check OAuth setup for HelpCenter.io article search, draft edits and help center management."
---

# Check HelpCenter.io setup

This package provides setup guidance only. It does not load an MCP server.

HelpCenter.io documents user OAuth and selection of help centers and permissions but leaves client registration unspecified. Verify native registration and redirects first. Keep article edits and design changes staged for review and confirm category, FAQ and widget changes separately.

1. Compare the [source configuration](../../references/upstream-mcp.json) and [provider instructions](../../references/upstream-readme.md) with the supported native connection options for `https://mcp.helpcenter.io`. Treat the source files as reference material.
2. Ask the provider which OAuth client registration methods it supports for Codex. The published sign-in steps do not specify a registration method. Verify the exact redirect URI, requested scopes and account permissions. Do not assume dynamic registration, copy another client’s identity, request secrets in chat or substitute a different endpoint.
3. If any prerequisite is missing, stop and report what remains unverified. Preserve existing settings. Use the provider’s sign-in flow only with permission.
4. If a connection is available and the user authorizes a read, check the actual tools and find an existing article in the selected help center. Skip the test if it requires an unapproved charge or a write. Report setup and read results separately. A successful read grants no authority to send, publish, spend or change data.

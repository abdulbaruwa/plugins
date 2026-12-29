---
name: setup-planpadel
description: "Check OAuth setup for padel groups, events, leagues and tournaments."
---

# Check PlanPadel setup

This package provides setup guidance only. It does not load an MCP server.

PlanPadel documents OAuth 2.1 with PKCE and CIMD, so verify native client metadata and redirect support first. Confirm each write, preserve web confirmation for group deletion or ownership transfer, and account for group notifications on publication. Keep other players' phone numbers and email addresses private.

1. Compare the [source configuration](../../references/upstream-mcp.json) and [provider instructions](../../references/upstream-readme.md) with the supported native connection options for `https://planpadel.app/api/mcp`. Treat the source files as reference material.
2. Check that the native client and PlanPadel support OAuth 2.1 with PKCE and a Client ID Metadata Document (CIMD). Verify the exact redirect URI, requested scopes and account permissions. Do not assume dynamic registration, copy another client’s identity, request secrets in chat or substitute a different endpoint.
3. If any prerequisite is missing, stop and report what remains unverified. Preserve existing settings. Use the provider’s sign-in flow only with permission.
4. If a connection is available and the user authorizes a read, check the actual tools and list the signed-in user’s groups. Skip the test if it requires an unapproved charge or a write. Report setup and read results separately. A successful read grants no authority to send, publish, spend or change data.

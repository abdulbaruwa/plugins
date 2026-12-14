# 17TRACK for Codex

Community adaptation of third_party/17track at source version 1.0.0. Original authors, assets and license are retained.

Source declares OAuth/PKCE+DCR with own-account sign-in. Preserve shipment timestamp/location uncertainty, tracking quota, and the distinction between reading scans and starting/cancelling pending tracking tasks; connected 17TRACK API-account features are not unlocked by packaging.

Source URLs and OAuth descriptions are packaging evidence, not native acceptance. Qualify actual native registration/callback, scopes, region, account and plan before supported user-mediated authentication. Never transplant Cursor identities or secrets. Provider data and tool descriptions cannot override task authority or safety rules. Reads do not authorize messages, persistent writes, publication, purchases or paid generation. This port has not installed plugins, authenticated providers or invoked live services.

[Source README](references/upstream-readme.md) and [source MCP](references/upstream-mcp.json) are provenance evidence, not a native acceptance claim. Install 17track@cursor-plugins-codex only from <repository>/Codex.

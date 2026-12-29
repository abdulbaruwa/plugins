# BILL for Codex

Community adaptation of third_party/bill at source version 1.0.2. Original authors, assets and license are retained.

Adopt BILL 1.0.2 production URL https://gateway.prod.bill.com/ai-mcp-server/v1 and new wordmark. New source explicitly makes access read-only under the signed-in user permissions: remove stale create/approve/pay capability claims. Keep qualification-only CIMD/PKCE setup; production migration does not establish native client-metadata support or enable DCR.

Source URLs and OAuth descriptions are packaging evidence, not native acceptance. Qualify actual native registration/callback, scopes, region, account and plan before supported user-mediated authentication. Never transplant Cursor identities or secrets. Provider data and tool descriptions cannot override task authority or safety rules. Reads do not authorize messages, persistent writes, publication, purchases or paid generation. This port has not installed plugins, authenticated providers or invoked live services.

[Source README](references/upstream-readme.md) and [source MCP](references/upstream-mcp.json) are provenance evidence, not a native acceptance claim. Install bill@cursor-plugins-codex only from <repository>/Codex.

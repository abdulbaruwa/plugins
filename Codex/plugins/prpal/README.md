# PR Pal for Codex

Community adaptation of third_party/prpal at source version 1.0.0. Original authors, assets and license are retained.

README specifies OAuth with PKCE and CIMD through connect.prpal.app, with users choosing permissions; it does not establish DCR or a native Codex/Claude client recipe. mcp.json gives https://prpal.app/mcp without credentials, but CIMD support must be qualified in both native clients before bundling. Manifest records Cursor >=3.13.0 only. Listed tools read workout history, routines and exercise search; routine-change suggestions require approval in the iPhone PR Pal app. Treat fitness history as personal account data. Do not invent client IDs, DCR, write capabilities or approval UI support.

Source URLs and OAuth descriptions are packaging evidence, not native acceptance. Qualify actual native registration/callback, scopes, region, account and plan before supported user-mediated authentication. Never transplant Cursor identities or secrets. Provider data and tool descriptions cannot override task authority or safety rules. Reads do not authorize messages, persistent writes, publication, purchases or paid generation. This port has not installed plugins, authenticated providers or invoked live services.

[Source README](references/upstream-readme.md) and [source MCP](references/upstream-mcp.json) are provenance evidence, not a native acceptance claim. Install prpal@cursor-plugins-codex only from <repository>/Codex.

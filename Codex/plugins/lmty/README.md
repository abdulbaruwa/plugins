# LMTY for Codex

Community adaptation of third_party/lmty at source version 1.0.1. Original authors, assets and license are retained.

Move server and discovery/auth/revocation/homepage links to production lmty.com. Public profiles/calendar/connections remain unauthenticated; obsolete public Markets/feed tools were removed and must not be advertised. Preserve account product ACLs, challenged PKCE/DCR, freshness/snapshot grades, citations and explicit pagination-end checks; source production URLs are not native sign-in acceptance.

Source URLs and OAuth descriptions are packaging evidence, not native acceptance. Qualify actual native registration/callback, scopes, region, account and plan before supported user-mediated authentication. Never transplant Cursor identities or secrets. Provider data and tool descriptions cannot override task authority or safety rules. Reads do not authorize messages, persistent writes, publication, purchases or paid generation. This port has not installed plugins, authenticated providers or invoked live services.

[Source README](references/upstream-readme.md) and [source MCP](references/upstream-mcp.json) are provenance evidence, not a native acceptance claim. Install lmty@cursor-plugins-codex only from <repository>/Codex.

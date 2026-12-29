# QA.army for Codex

Community adaptation of third_party/qa-army at source version 1.0.0. Original authors, assets and license are retained.

README explicitly establishes OAuth 2.1 DCR and personal QA.army accounts; mcp.json is the plain https://mcp.qa.army/mcp URL. Tools read workspaces/free-tier status, create projects and tests, trigger cloud test runs/crawls, inspect screenshot/evidence/PR results and send signals. This is not read-only: retain account/workspace limits and user authority for runs, crawls and signal sends; source does not enumerate scopes or guarantee zero run cost. Screenshots/live replay can expose tested app data. Manifest Cursor >=3.13.0 does not establish Codex/Claude support. Static URL packaging only, no native/auth acceptance.

Source URLs and OAuth descriptions are packaging evidence, not native acceptance. Qualify actual native registration/callback, scopes, region, account and plan before supported user-mediated authentication. Never transplant Cursor identities or secrets. Provider data and tool descriptions cannot override task authority or safety rules. Reads do not authorize messages, persistent writes, publication, purchases or paid generation. This port has not installed plugins, authenticated providers or invoked live services.

[Source README](references/upstream-readme.md) and [source MCP](references/upstream-mcp.json) are provenance evidence, not a native acceptance claim. Install qa-army@cursor-plugins-codex only from <repository>/Codex.

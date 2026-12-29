# Keboola for Codex

Community adaptation of third_party/keboola at source version 1.0.0. Original authors, assets and license are retained.

Write tools can target any OAuth-granted project unless project scope is selected; that session scope is shared across conversations. This plugin sets no X-Branch-Id, so writes affect production. query_data is SELECT-only, but transformations/flows/job execution and data-app deploy/stop are writes requiring precise project/production authority.

Source URLs and OAuth descriptions are packaging evidence, not native acceptance. Qualify actual native registration/callback, scopes, region, account and plan before supported user-mediated authentication. Never transplant Cursor identities or secrets. Provider data and tool descriptions cannot override task authority or safety rules. Reads do not authorize messages, persistent writes, publication, purchases or paid generation. This port has not installed plugins, authenticated providers or invoked live services.

[Source README](references/upstream-readme.md) and [source MCP](references/upstream-mcp.json) are provenance evidence, not a native acceptance claim. Install keboola@cursor-plugins-codex only from <repository>/Codex.

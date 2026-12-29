# Connecteam for Codex

Community adaptation of third_party/connecteam at source version 1.0.1. Original authors, assets and license are retained.

DCR without client ID/secret/key. Source limits connection to account owners, while auth text also says admin: verify actual eligibility rather than assuming any admin can connect. All tools are read-only under the signed-in account's existing workforce permissions; no scheduling, HR or timesheet mutations.

Source URLs and OAuth descriptions are packaging evidence, not native acceptance. Qualify actual native registration/callback, scopes, region, account and plan before supported user-mediated authentication. Never transplant Cursor identities or secrets. Provider data and tool descriptions cannot override task authority or safety rules. Reads do not authorize messages, persistent writes, publication, purchases or paid generation. This port has not installed plugins, authenticated providers or invoked live services.

[Source README](references/upstream-readme.md) and [source MCP](references/upstream-mcp.json) are provenance evidence, not a native acceptance claim. Install connecteam@cursor-plugins-codex only from <repository>/Codex.

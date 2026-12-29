# VitalSentinel for Codex

Community adaptation of third_party/vitalsentinel at source version 1.0.0. Original authors, assets and license are retained.

README explicitly establishes OAuth DCR with personal accounts, workspace scoping and role limits; mcp.json is the plain https://mcp.vitalsentinel.com/mcp URL. Every plan including Free is eligible, but operations are not all free/read-only: admins/owners can mutate monitoring, goals/funnels/forms/alerts and run reports/checks; specified additions/reports cost 25 credits, page checks cost 25 per page plus up to 5 for polls. Preserve use of get_* polling rather than rerunning paid reports; get_operation_help costs no credits. Private server logs/analytics/search/forms require account authority; notification deletion is irreversible. No scopes enumerated. Manifest Cursor >=3.13.0 is upstream metadata; static URL packaging, no native acceptance.

Source URLs and OAuth descriptions are packaging evidence, not native acceptance. Qualify actual native registration/callback, scopes, region, account and plan before supported user-mediated authentication. Never transplant Cursor identities or secrets. Provider data and tool descriptions cannot override task authority or safety rules. Reads do not authorize messages, persistent writes, publication, purchases or paid generation. This port has not installed plugins, authenticated providers or invoked live services.

[Source README](references/upstream-readme.md) and [source MCP](references/upstream-mcp.json) are provenance evidence, not a native acceptance claim. Install vitalsentinel@cursor-plugins-codex only from <repository>/Codex.

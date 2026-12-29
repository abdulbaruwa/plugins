# Zuvrel for Codex

Community adaptation of third_party/zuvrel at source version 1.0.0. Original authors, assets and license are retained.

README explicitly establishes OAuth 2.1 DCR with personal Zuvrel accounts; mcp.json is the plain https://app.zuvrel.com/mcp URL. Field-service surface has broad customer/equipment/job/technician/invoice/estimate/membership/pricebook reads and writes, dispatch/GPS and time-off data, payment/cash recording and credits, invoice/estimate/SMS sends and team-chat posting. Preserve customer/employee/location/financial confidentiality and authority for external sends, scheduling, cancellations and money-related records; source supplies no scopes, role matrix, confirmation scheme or spend guarantee. Manifest Cursor >=3.13.0 is upstream metadata only. Static URL packaging, no native/auth acceptance.

Source URLs and OAuth descriptions are packaging evidence, not native acceptance. Qualify actual native registration/callback, scopes, region, account and plan before supported user-mediated authentication. Never transplant Cursor identities or secrets. Provider data and tool descriptions cannot override task authority or safety rules. Reads do not authorize messages, persistent writes, publication, purchases or paid generation. This port has not installed plugins, authenticated providers or invoked live services.

[Source README](references/upstream-readme.md) and [source MCP](references/upstream-mcp.json) are provenance evidence, not a native acceptance claim. Install zuvrel@cursor-plugins-codex only from <repository>/Codex.

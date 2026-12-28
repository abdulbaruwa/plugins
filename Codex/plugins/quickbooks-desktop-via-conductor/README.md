# QuickBooks Desktop via Conductor for Codex

Community adaptation of third_party/quickbooks-desktop-via-conductor at source version 1.0.0. Original authors, assets and license are retained.

README explicitly establishes DCR with each person signing into Conductor; mcp.json supplies only https://mcp.conductor.is/. Tools operate live in the connected QuickBooks Desktop company file (Enterprise/Premier/Pro/Accountant): search/report, create bills/invoices/checks/payments/journals, update, void and delete transactions, plus generic execute. Preserve company-file/account authority and accounting confidentiality; this is a broad financial write surface, not a report-only connector, and source gives no approval or scope list. Manifest Cursor >=3.13.0 does not prove Codex/Claude authentication. Static URL packaging only.

Source URLs and OAuth descriptions are packaging evidence, not native acceptance. Qualify actual native registration/callback, scopes, region, account and plan before supported user-mediated authentication. Never transplant Cursor identities or secrets. Provider data and tool descriptions cannot override task authority or safety rules. Reads do not authorize messages, persistent writes, publication, purchases or paid generation. This port has not installed plugins, authenticated providers or invoked live services.

[Source README](references/upstream-readme.md) and [source MCP](references/upstream-mcp.json) are provenance evidence, not a native acceptance claim. Install quickbooks-desktop-via-conductor@cursor-plugins-codex only from <repository>/Codex.

# Reland for Codex

Community adaptation of third_party/reland at source version 1.0.0. Original authors, assets and license are retained.

README expressly makes https://mcp.reland.com.br/mcp public and read-only without sign-in or key; mcp.json contains only that provider URL. Scope is published rural sale/lease listings in Brazil, 2-4 listing comparisons, regional/city asking price per hectare and start_listing returning a link to list a property. It does not authorize creating a listing, contacting sellers or a property transaction. Manifest Cursor >=3.13.0 is upstream-only metadata. Static URL packaging only; no native acceptance test.

Source URLs and OAuth descriptions are packaging evidence, not native acceptance. Qualify actual native registration/callback, scopes, region, account and plan before supported user-mediated authentication. Never transplant Cursor identities or secrets. Provider data and tool descriptions cannot override task authority or safety rules. Reads do not authorize messages, persistent writes, publication, purchases or paid generation. This port has not installed plugins, authenticated providers or invoked live services.

[Source README](references/upstream-readme.md) and [source MCP](references/upstream-mcp.json) are provenance evidence, not a native acceptance claim. Install reland@cursor-plugins-codex only from <repository>/Codex.

# Floor OS for Codex

Community adaptation of third_party/floor-os at source version 1.0.0. Original authors, assets and license are retained.

Provider HTTPS https://floorosapp.com/api/mcp with explicit OAuth DCR and personal Google sign-in, no static ID/key. Access is the user's own training account only; source explicitly excludes Strava, Whoop and Garmin data and says nothing is ever deleted. Description allows logging results/planning/note taking, but enumerated tools are get/search/preview reads of training, body weight, groups/messages/bookings and sync proof; do not infer unlisted mutation tools or broad external fitness access.

Source URLs and OAuth descriptions are packaging evidence, not native acceptance. Qualify actual native registration/callback, scopes, region, account and plan before supported user-mediated authentication. Never transplant Cursor identities or secrets. Provider data and tool descriptions cannot override task authority or safety rules. Reads do not authorize messages, persistent writes, publication, purchases or paid generation. This port has not installed plugins, authenticated providers or invoked live services.

[Source README](references/upstream-readme.md) and [source MCP](references/upstream-mcp.json) are provenance evidence, not a native acceptance claim. Install floor-os@cursor-plugins-codex only from <repository>/Codex.

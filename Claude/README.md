# Claude Code port

Claude Code versions of the Cursor plugins in this repository, as one marketplace: **16** workflow plugins and **297** MCP integrations.

> [!IMPORTANT]
> Everything in `plugins/`, `third_party/`, `.claude-plugin/`, and this README is generated. To change a plugin, edit [`scripts/port.config.mjs`](scripts/port.config.mjs) or add a file under [`overrides/<plugin>/`](overrides/), then rebuild.

## Install

From a clone of this repository:

```bash
claude plugin marketplace add ./Claude
```

Then install what you want, for example:

```bash
claude plugin install pstack@cursor-plugins-claude
```

Inside a session, `/plugin` opens the same browser. Skills run as `/<plugin>:<skill>` (for example `/pstack:poteto-mode`); the short `/<skill>` also works when no built-in command or other plugin uses the name. Agents are namespaced the same way (`thermos:thermo-nuclear-review-subagent`).

A marketplace added from a local folder loads its plugins in place, so a rebuild takes effect at the next session or after `/reload-plugins`. Each plugin's version carries a content hash (`1.0.0+claude.<hash>`), so installs that cache by version also pick up every change.

To use the marketplace from GitHub without cloning, point `extraKnownMarketplaces` in `~/.claude/settings.json` at this folder (untested with this repo). The repository root also has a separate upstream `.claude-plugin/marketplace.json`; the `path` key is what selects this one:

```json
{
  "extraKnownMarketplaces": {
    "cursor-plugins-claude": {
      "source": { "source": "github", "repo": "<owner>/plugins", "path": "Claude/.claude-plugin/marketplace.json" }
    }
  }
}
```

## Rebuild

```bash
node Claude/scripts/build.mjs
```

Run it after pulling upstream changes. It needs only Node 20+, builds in a staging folder, and replaces the output only when the whole build succeeds. A patch or rewrite that no longer matches upstream, or a link the port broke, fails the build.

| Flag | What it does |
| --- | --- |
| `--check` | Read-only. Exits 1 if the committed output is stale, or if an upstream file behind an override changed since the last `--lock`. |
| `--lock` | Rebuilds, then marks the current upstream files behind `overrides/` as reviewed. Run it after you update an override. |
| `--validate` | Read-only. Runs `claude plugin validate --strict` on the marketplace and every plugin. |
| `--residuals` | Read-only. Lists lines in the output that still mention Cursor, Grok, `.cursor/`, or Cursor-only tool parameters, so you can audit the port. |

The PR review helpers require Python 3.9 or later and create separate artifacts for every run. See [Maintaining both plugin ports](UPDATING.md) for the override workflow, regression checks, strict Claude CI, and weekly reconciliation. CI prepares evidence; merging stays manual.

## How the port maps Cursor to Claude Code

| Cursor | Claude Code |
| --- | --- |
| `.cursor-plugin/plugin.json` | `.claude-plugin/plugin.json` (same metadata; `logo` becomes `icon`; version gets a `+claude.<hash>` suffix) |
| `variables` + `${VAR}` in `mcp.json` | `userConfig` + `${user_config.VAR}` in `.mcp.json` (tokens marked `sensitive`) |
| `rules/*.mdc` with `alwaysApply: true` | `context/*.md` printed into context by a `SessionStart` hook |
| `rules/*.mdc` with `globs` | A skill with `paths` |
| Skills with `disable-model-invocation: true` that other skills route to | Same skills, plus a `SessionStart` note listing them and their paths, and a note in each agent (Claude Code hides user-only skills from the model and the Skill tool refuses them) |
| Agent `model: fast` / `inherit` / a Grok slug | `haiku` / `inherit` / `opus` (effort carried over) |
| Agent `readonly: true` | `disallowedTools: Edit, Write, NotebookEdit` (Bash stays available, so this is not a hard read-only sandbox) |
| `Task` tool, `AskQuestion`, `subagent_type: "explore"` | `Agent` tool, `AskUserQuestion`, `subagent_type: "Explore"` |
| `subagent_type: "<agent>"` | `subagent_type: "<plugin>:<agent>"` |
| Task `resume`, `readonly`, `environment: "cloud"` | `SendMessage`, a read-only brief, `isolation: "worktree"` |
| `.cursor/rules/`, `.cursor/skills/`, `AGENTS.md` | `.claude/rules/`, `.claude/skills/`, `CLAUDE.md` (or `AGENTS.md`); lists of repo guidance to read keep both |
| `~/.cursor/projects/<slug>/agent-transcripts/` | `~/.claude/projects/<slug>/*.jsonl` |
| Hooks (`stop`, `afterFileEdit`, `subagentStop`, `followup_message`) | Hand-ported in `overrides/` (`Stop`, `PostToolUse`, `SubagentStop`, `{"decision": "block"}`) |
| Canvas skills | Self-contained HTML pages |
| `CHANGELOG.md` | Copied unchanged (it records upstream's history) |

## Workflow plugins

| Plugin | Changes from Cursor |
| --- | --- |
| [Teaching](plugins/teaching/) | Ported as-is. |
| [Continual Learning](plugins/continual-learning/) | The Stop hook runs on Node instead of Bun and keeps its cadence state in the plugin's data directory. Mines Claude Code transcripts (`~/.claude/projects/<slug>/*.jsonl`) and writes `CLAUDE.md`, or `AGENTS.md` when the repo has no `CLAUDE.md`. |
| [Cursor Team Kit](plugins/cursor-team-kit/) | Cursor's always-apply rules are injected by a `SessionStart` hook. `pr-review-canvas` uses an isolated run directory, accurate visible diffs, and a task-owned preview instead of Cursor's in-app browser. |
| [Thermos](plugins/thermos/) | Agent references are namespaced (`thermos:thermo-nuclear-review-subagent`). The review agents read their rubric skills by path, since the Skill tool refuses user-only skills. |
| [Create Plugin](plugins/create-plugin/) | Rewritten to scaffold and validate Claude Code plugins (`.claude-plugin/plugin.json`, `claude plugin init`, `claude plugin validate`). |
| [Agent Compatibility](plugins/agent-compatibility/) | Review agents run on `haiku` (Cursor's `fast`) with file-writing tools disabled; they can still run shell commands. The published scanner checks Cursor files (`.cursor/rules`, `.cursor/mcp.json`); the review agent treats `CLAUDE.md`, `.claude/`, and `.mcp.json` as equivalents. |
| [CLI for Agents](plugins/cli-for-agent/) | Ported as-is. |
| [PR Review Canvas](plugins/pr-review-canvas/) | Renders a self-contained HTML review page in an isolated run directory with accurate visible diffs and a task-owned preview. |
| [Docs Canvas](plugins/docs-canvas/) | Renders a self-contained HTML page instead of a Cursor Canvas. The skill is still a placeholder upstream. |
| [Cursor SDK](plugins/cursor-sdk/) | Unchanged: teaches the `@cursor/sdk` TypeScript SDK. Code it writes needs a Cursor API key. |
| [Origin Apps](plugins/origin-apps/) | Unchanged: Cursor Origin API skills. |
| [Orchestrate](plugins/orchestrate/) | Unchanged workflow: from Claude Code you act as the dispatcher, which kicks off a Cursor cloud planner through `@cursor/sdk`. Needs a Cursor account billed for cloud agents, `CURSOR_API_KEY`, `bun` on `PATH`, and `bun install` in the installed copy's `skills/orchestrate/scripts/` (again after each update). Install `cursor-sdk` too; the skill calls it required reading. |
| [pstack](plugins/pstack/) | Model roles map to Claude aliases: `sonnet` for code, `opus` for judgment and prose, both for second opinions. `/setup-pstack` writes `~/.claude/rules/pstack-models.md`. Cursor's cloud subagents become local subagents in worktrees, and `resume` becomes `SendMessage`. Playbooks that assumed one VM per lane (Orchestrate, Autopilot, Multi-phase plan) now share this machine's CPU and ports. Claude Code has no Custom Modes: start each task with `/pstack:poteto-mode`. The guide pages under `docs/guide/` still describe some Cursor UI. Leaves out the Cursor Automations pack (`automations/benny`) and `make-bot-ui` (Grok Bot webhooks). Adds about 3.5k tokens of always-on context per session (its skill list plus the hidden-skill note). |
| [dyl-stack](plugins/dyl-stack/) | Agent references are namespaced (`dyl-stack:dyl-agent`, `thermos:…`). Repo guidance reads `CLAUDE.md`/`AGENTS.md` and `.claude/rules/`/`.cursor/rules/`. Deep reviews use a `general-purpose` bug-hunting subagent in place of Cursor's Bugbot. Builds on pstack, thermos, and cursor-team-kit; install those too. `build-figma` also needs a Figma plugin (`/plugin install figma`). |
| [Grok Voice](plugins/grok-voice/) | Unchanged: adds xAI Grok voice APIs to your app. Grok here is the product being integrated. |
| [Advisor](plugins/advisor/) | Claude Code has a built-in advisor (`/advisor`) on the Anthropic API; prefer it there. This plugin runs as `/advisor:advisor` and suits Bedrock, Google Cloud, and Foundry, or when you want explicit checkpoints and a consult log. Hooks rewritten for Claude Code: `PostToolUse` marks edits, `SubagentStop` logs consults, `Stop` posts the pre-completion nudge. They need `jq`. The advisor subagent defaults to `opus` at `xhigh` effort. State lives in `.claude/advisor/`. |

## MCP integrations

OAuth servers may sign in through `/mcp`; plugins with a required token prompt for it when enabled. Verify the provider's registration and redirect requirements before use. Claude Code uses a `localhost` callback, and some providers add an allowlist gate: Square allowlists clients, while Greenhouse and Workable pin `http://localhost:8787/callback` for their admins to allowlist. Static packaging does not establish authentication, entitlement, or live tool coverage.

| Plugin | Description | Asks for |
| --- | --- | --- |
| [Playwright](third_party/playwright/) | Navigate, click, screenshot, and test in a real browser. | — |
| [GitHub](third_party/github/) | Manage repos, issues, pull requests, and Actions. | `GITHUB_PERSONAL_ACCESS_TOKEN` |
| [Ashby](third_party/ashby/) | Search candidates, prep interviews, and manage pipeline tasks. | — |
| [Greenhouse](third_party/greenhouse/) | Search candidates, jobs, and applications, and review scorecards in Greenhouse Recruiting. | — |
| [Intercom](third_party/intercom/) | Search conversations, contacts, and Help Center articles. | — |
| [Clay](third_party/clay/) | Enrich people and companies, run AI research agents. | — |
| [Circleback](third_party/circleback/) | Search meetings, transcripts, action items, and emails. | — |
| [Navan](third_party/navan/) | Query expenses, travel bookings, policies, and cards. | — |
| [Profound](third_party/profound/) | Track AI visibility, sentiment, and citations. | — |
| [Juicebox](third_party/juicebox/) | Query recruiting analytics, shortlists, and sourcing agents. | — |
| [Outreach](third_party/outreach/) | Search sequences, prospects, and Kaia meetings. | — |
| [Amplemarket](third_party/amplemarket/) | Search people and companies, enrich leads, run sequences. | — |
| [Klaviyo](third_party/klaviyo/) | Manage profiles, segments, campaigns, and flows. | — |
| [Customer.io](third_party/customer-io/) | Build campaigns, manage segments, and query people. | — |
| [MailerLite](third_party/mailerlite/) | Manage subscribers, groups, campaigns, and automations. | — |
| [Brevo](third_party/brevo/) | Manage contacts, email and SMS campaigns, and CRM deals. | `BREVO_MCP_TOKEN` |
| [Typeform](third_party/typeform/) | Build forms, analyze responses, and manage contacts. | — |
| [Jotform](third_party/jotform/) | Create and edit forms, then read submissions. | — |
| [Semrush](third_party/semrush/) | Research keywords, backlinks, traffic, and competitors. | — |
| [Ahrefs](third_party/ahrefs/) | Research keywords, backlinks, rankings, and site health. | — |
| [GoDaddy](third_party/godaddy/) | Brainstorm domain names and check availability. | — |
| [Upwork](third_party/upwork/) | Search talent, post jobs, and manage contracts. | — |
| [Workable](third_party/workable/) | Search candidates, move pipelines, and manage HR records. | — |
| [Brex](third_party/brex/) | Query expenses, receipts, bills, cards, and travel. | — |
| [Todoist](third_party/todoist/) | Create, find, and complete tasks and projects. | — |
| [Calendly](third_party/calendly/) | Check availability and book, cancel, or reschedule. | — |
| [Smartsheet](third_party/smartsheet/) | Query and update sheets, rows, and workspaces. | `SMARTSHEET_API_TOKEN` |
| [Wrike](third_party/wrike/) | Search projects, create tasks, and post comments. | `WRIKE_ACCESS_TOKEN` |
| [Coda](third_party/coda/) | Search docs, read pages, and update tables. | — |
| [Guru](third_party/guru/) | Search company knowledge and draft verified answers. | — |
| [Fireflies](third_party/fireflies/) | Search meeting transcripts, summaries, and action items. | — |
| [Otter.ai](third_party/otter/) | Search meeting history and pull full transcripts. | — |
| [Fathom](third_party/fathom/) | Search meetings and pull transcripts and summaries. | — |
| [Craft](third_party/craft/) | Search, create, and update documents and daily notes. | — |
| [Mem](third_party/mem/) | Capture, search, and organize notes and collections. | — |
| [Readwise](third_party/readwise/) | Search highlights and Reader documents, save articles. | — |
| [Similarweb](third_party/similarweb/) | Analyze website traffic, audiences, and competitors. | `SIMILARWEB_API_KEY` |
| [Attio](third_party/attio/) | Search and update CRM records, lists, notes, and tasks. | — |
| [Hunter](third_party/hunter/) | Find and verify emails, discover companies, and save leads. | `HUNTER_API_KEY` |
| [Stable](third_party/stable/) | Find mail, read scanned documents, and call Stable API endpoints. | `STABLE_API_KEY` |
| [Gamma](third_party/gamma/) | Generate presentations, documents, and webpages. | — |
| [Webull](third_party/webull/) | View accounts, positions, orders, watchlists, and market data. | — |
| [S&P Global](third_party/sp-global/) | Query S&P Capital IQ financials, prices, and transcripts. | — |
| [Interactive Brokers](third_party/interactive-brokers/) | Review positions, balances, P&L, and draft trade instructions. | — |
| [Meltwater](third_party/meltwater/) | Search media and social mentions and pull analytics. | — |
| [Daloopa](third_party/daloopa/) | Pull source-linked fundamentals, KPIs, filings, and prices. | — |
| [PitchBook](third_party/pitchbook/) | Research private companies, deals, investors, and funds. | — |
| [Excalidraw](third_party/excalidraw/) | Draw and export hand-drawn diagrams from chat. | — |
| [Statsig](third_party/statsig/) | Inspect and manage feature gates, experiments, dynamic configs, and metrics. | — |
| [Robinhood](third_party/robinhood/) | View portfolios, positions, orders, watchlists, and market data, and trade in a Robinhood Agentic account. | — |
| [Coinbase](third_party/coinbase/) | Check balances, get quotes, and preview or place trades. | — |
| [etoro](third_party/etoro-trading/) | View your eToro portfolio, balances, positions, and watchlists, research instruments and traders, and prepare and place trades. | — |
| [TinyFish](third_party/tinyfish/) | Browse and automate the web with TinyFish: run multi-step web automations, search the web, extract clean page content, and drive remote stealth browser sessions. | — |
| [beehiiv](third_party/beehiiv/) | Run your beehiiv newsletter from chat: draft and edit posts, organize subscribers with tags, custom fields, and segments, build automations, and review publication, post, and website performance. | — |
| [Trello](third_party/trello/) | Manage your Trello workspace from chat: browse and create boards, view and move lists, create, update, move, archive, and complete cards with labels and due dates, manage checklists, capture Inbox cards, schedule Planner focus time, and search across boards. | — |
| [Buffer](third_party/buffer/) | Manage social media with Buffer: draft, schedule, and publish posts across connected channels, manage the queue and ideas, and review post performance. | — |
| [Plaud](third_party/plaud/) | Work with your Plaud recordings: list and search meetings and voice notes, read full transcripts with speaker labels, and pull AI summaries, action items, and key topics into your workflow. | — |
| [PostHog MCP](third_party/posthog-mcp/) | Work with PostHog from chat: query product analytics and run SQL, manage feature flags and experiments, triage error tracking issues, and review session replays, surveys, and dashboards (URL-only connector to PostHog's hosted MCP server). | — |
| [Square](third_party/square/) | Work with payments, orders, catalog, customers, and invoices. | — |
| [Finary](third_party/finary/) | Read your net worth, accounts, holdings, spending, and budgets. | — |
| [TikTok for Business](third_party/tiktok-for-business/) | Manage TikTok ad campaigns, ad groups, ads, audiences, creatives, and reports. | — |
| [Gusto](third_party/gusto/) | Work with payroll, employees, contractors, time off, and reports. | — |
| [Lark](third_party/lark/) | Search, create, and update Lark Suite docs, and read Lark messages and groups. | — |
| [Feishu](third_party/feishu/) | Search, create, and update Feishu docs, and read Feishu messages and groups. | — |
| [RingCentral Phone](third_party/ringcentral-phone/) | Read call activity, AI call notes, SMS, voicemail, and fax, and send SMS. | — |
| [RingCentral Chat](third_party/ringcentral-chat/) | Read team chats and posts, send messages, and manage teams, tasks, and notes. | — |
| [Rippling](third_party/rippling/) | Look up people, time off, and company policy in Rippling, and file time-off requests and draft hires. | `RIPPLING_MCP_URL` |
| [Questrade](third_party/questrade/) | Read your Questrade portfolio, get live market data, and discuss potential trades. | — |
| [FitMetrics](third_party/fitmetrics/) | Review Trainerize clients and check-ins, and update macros, messages, and programs. | `FITMETRICS_API_KEY` |
| [Metricool](third_party/metricool/) | Plan and publish social posts, pull metrics and reports, and manage inbox, reviews, and ads across your Metricool brands. | — |
| [Eight Sleep](third_party/eight-sleep/) | Connect your Eight Sleep account to see your sleep scores, stages and heart metrics, check your Pod's status and temperature settings, and manage your alarms and your side of the Pod, with your approval for each change. | — |
| [PayPal](third_party/paypal/) | Work with invoices, orders, refunds, subscriptions, disputes, and transactions in PayPal. | — |
| [Engine](third_party/engine/) | Search and book hotels, shorten or cancel stays, and check support cases in Engine. | — |
| [Squarespace](third_party/squarespace/) | Brainstorm business names and check domain availability, pricing, and checkout links on Squarespace. | — |
| [Hospitable](third_party/hospitable/) | Manage short-term rental properties, reservations, calendars, guest messages, tasks, payouts, and owner statements in Hospitable. | — |
| [Close](third_party/close/) | Search and update leads, contacts, opportunities, tasks, and conversations in Close. | — |
| [FactSet](third_party/factset/) | Query FactSet fundamentals, prices, estimates, ownership, and company data. | — |
| [Rillet](third_party/rillet/) | Query financial reports and manage customers, invoices, bills, contracts, and vendors in Rillet. | — |
| [Item](third_party/item/) | Search, create, and update CRM contacts, companies, and custom objects, run saved views, manage lists, notes, and tasks, and ask the Item assistant about your customer data. | — |
| [HQ](third_party/hq/) | Read and capture company knowledge, projects, policies, files, and skills, message teammates and bots, and call governed integrations in HQ by Indigo. | — |
| [CreateOS](third_party/createos/) | Deploy and manage projects, environments, deployments, domains, logs, cron jobs, security scans, templates, and sandboxes on NodeOps CreateOS. | `CREATEOS_API_KEY` |
| [Fiscal.ai](third_party/fiscal-ai/) | Pull source-linked financials, filings, ratios, prices, segments, KPIs, ownership, fund letters, and news from Fiscal.ai. | — |
| [LMTY](third_party/lmty/) | Read tracked competitors, competitive intelligence reports, change logs, evidence, social mentions, and market feeds for your products, and browse LMTY's public company, product, and person profiles, with their event calendars and connections. | — |
| [Sabre Developer Hub](third_party/sabre-developer-hub/) | Search and read Sabre Developer Hub documentation, OpenAPI specs, and Sabre-published agent skills for travel APIs, SDKs, and product collections. | — |
| [FreshBooks](third_party/freshbooks/) | Manage invoices, clients, expenses, bills, time tracking, and accounting reports. | — |
| [Campfire](third_party/campfire/) | Pull financial statements, ledgers, AR/AP, revenue recognition, and close status, and ask Ember about your books. | — |
| [Easyship](third_party/easyship/) | Compare courier rates, create shipments, buy labels, book pickups, track parcels, and read shipping analytics across 550+ couriers. | — |
| [folk](third_party/folk/) | Search and update people, companies, deals, notes, tasks, and interactions, enrich contacts, and run email campaigns in folk. | — |
| [Ploid](third_party/ploid/) | Search people, run source-reviewed research on one person, and build verified lists of people and decision-makers from Ploid's people index. | — |
| [lemlist](third_party/lemlist/) | Create multichannel outreach campaigns, build and preview sequences, add and enrich leads, manage CRM contacts, work inbox replies, read campaign stats, and check deliverability and DNS health in lemlist. | — |
| [Publer](third_party/publer/) | Create, schedule, and publish social media posts, manage drafts, ideas, labels, and media, and review analytics and competitor performance in Publer. | — |
| [Scalable Capital](third_party/scalable-capital/) | Explore your Scalable portfolio. Review and confirm supported orders in chat, then approve them in the Scalable app. Agentic Investing connects your Scalable account to Grok or Grok Bot once you have authorised it. Grok or Grok Bot can then view account information and place orders. AI makes mistakes. Scalable Capital does not review or monitor Grok or Grok Bot and does not provide investment advice. Grok’s and Grok Bot’s responses and actions are subject exclusively to the terms of xAI. You bear the risks of investing. | — |
| [Orion Sleep](third_party/orion-sleep/) | Control your Orion Sleep System temperature, schedule, and settings. Set yourself away, add a guest, and even read your sleep insights. | — |
| [eSky](third_party/esky/) | List eSky destination countries and search and compare flight-and-hotel holiday packages, with prices, hotel details, and booking links. | — |
| [Newegg](third_party/newegg/) | Search Newegg products and deals on computer hardware and electronics, compare prices and ratings, and read product details before buying on newegg.com. | — |
| [Vonage](third_party/vonage/) | Search the Vonage developer docs and get API references, SDK details, code samples, tutorials, and troubleshooting help for Vonage APIs. | — |
| [Wego](third_party/wego/) | Search and compare live flights and hotels on Wego, find airports and cities, look up public holidays, and get checkout links to book. | — |
| [Binance](third_party/binance/) | Read live Binance market data with no sign-in, including USDⓈ-M futures prices, price tickers, order books, candlesticks, and funding rates. | — |
| [Glassnode](third_party/glassnode/) | Look up the crypto assets and metrics Glassnode covers, read metric metadata, and fetch on-chain and market metrics for one or many assets. | — |
| [SeatGeek](third_party/seatgeek/) | Search SeatGeek for concerts, sports, theater, and other live events, browse dates, venues, and starting prices, and see ticket listings by section and row. | — |
| [Luxury Escapes](third_party/luxury-escapes/) | Search Luxury Escapes hotel offers, compare pricing, ratings, and included amenities, and get links to book each offer on Luxury Escapes. | — |
| [Wolfram](third_party/wolfram/) | Get computed answers from Wolfram\|Alpha, run Wolfram Language code, and search Wolfram documentation. | — |
| [DEWA](third_party/dewa/) | Check DEWA bill balances, browse DEWA services, find EV chargers and Customer Happiness Centers, get support options, and read news from Dubai Electricity and Water Authority. | — |
| [Morpho](third_party/morpho/) | Read live Morpho vault, market, position, and docs data, and prepare unsigned transactions for your own wallet to sign. Never signs or sends. | — |
| [Redocly](third_party/redocly/) | Write, lint, and document APIs with Redocly. Skills for Redocly CLI, lint rules, and Redocly docs projects, plus live search across the Redocly docs. | — |
| [Airtasker](third_party/airtasker/) | Browse and post Airtasker tasks, review the offers on your tasks, hire a Tasker by accepting an offer, and look up user profiles. | — |
| [Tactiq](third_party/tactiq/) | Search your Tactiq meetings and read their details, summaries, action items, AI artifacts, transcripts, and transcript excerpts. | — |
| [Phrase](third_party/phrase/) | Read, search, and update Phrase Strings, TMS, Language AI, Quality Evaluator, style guides, and Connectors data, and look up Phrase guides and knowledge base articles in Phrase. | — |
| [Stack Overflow](third_party/stack-overflow/) | Search your company's Stack Overflow Internal knowledge base and read the full answers, with links back to each source. | — |
| [Alchemy](third_party/alchemy/) | Read balances, prices, NFTs, transfers, and other on-chain data across 100+ chains, simulate and trace transactions, and manage apps and gas policies with Alchemy. | — |
| [Canny](third_party/canny/) | Search, create, and organize ideas and insights, see the revenue behind each request, manage companies, users, and the public portal, and write changelog entries in Canny. | — |
| [AssemblyAI](third_party/assemblyai/) | Transcribe audio and video, label speakers, translate and summarize transcripts, pull out action items, and redact PII with AssemblyAI. | — |
| [Quantum Metric](third_party/quantum-metric/) | Run analytics queries, funnels, and dashboard cards, analyze drop-off, and summarize sessions and replays in Quantum Metric. | — |
| [Taskade](third_party/taskade/) | Manage projects, tasks, AI agents, and automations, edit and build Taskade Genesis apps, and copy App Kits in Taskade. | — |
| [Axiom](third_party/axiom/) | Query logs, traces, and metrics, explore service maps, and create and manage dashboards, monitors, and notifiers in Axiom. | — |
| [Plivo](third_party/plivo/) | Send SMS, make calls, buy and manage phone numbers, diagnose failed calls and messages, and call any Plivo API operation with Plivo. | — |
| [Pinata](third_party/pinata/) | Upload files to public or private IPFS, organize them into groups, create gateway links, pin by CID, and vectorize files with Pinata. | — |
| [Artificial Analysis](third_party/artificial-analysis/) | Compare AI models and API providers on intelligence, price, speed, and latency, and rank image, video, speech, and music models with Artificial Analysis benchmarks. | — |
| [Magic Hour](third_party/magic-hour/) | Generate and edit images and video, including face swap, lip sync, talking photos, and translation, and create music and speech with Magic Hour. | — |
| [PixVerse](third_party/pixverse/) | Generate and edit videos and images, create speech and music, use templates and effects, and finish footage with timeline edits in PixVerse. | — |
| [IPinfo](third_party/ipinfo/) | Look up IP address data, geolocation, and network ownership, detect VPNs, proxies, Tor, and residential proxies, and check your quota with IPinfo. | — |
| [Deliverect](third_party/deliverect/) | Read orders, sales and billing reports, stores and opening hours, menus and schedules, and operational issues such as paused channels and failed orders in Deliverect. | — |
| [Paperform](third_party/paperform/) | Build and publish forms that take payments and bookings, summarize submissions, build and test Stepper workflows, and send Papersign documents in Paperform. | — |
| [Raindrop.io](third_party/raindrop/) | Search, save, and organize bookmarks, collections, tags, and highlights, and find misplaced, mistagged, duplicate, or broken bookmarks in Raindrop.io. | — |
| [RocketReach](third_party/rocketreach/) | Search people and companies with buyer signals, look up verified emails and phone numbers, enrich companies, and verify email addresses with RocketReach. | — |
| [Pollo AI](third_party/pollo/) | Generate and edit images, video, speech, and music with many models, estimate credits, transcribe and translate video, and assemble cuts in Pollo AI. | — |
| [Tolstoy](third_party/tolstoy/) | Create images and videos from your store's products, manage your media library and read store analytics with Tolstoy. Once a brand connects them in Tolstoy, the Tolstoy Agent also reaches Instagram, Meta Ads, Pinterest, YouTube, OpenAI Ads (ChatGPT Ads), Gorgias, Triple Whale, Attentive, Yotpo, Judge.me, Okendo, Postscript, Rebuy, Nosto, Klevu, Bazaarvoice, Smile.io, Loop Returns, AfterShip, Feedonomics, Channable, Akeneo and Brandfolder. | — |
| [Fish Audio](third_party/fish-audio/) | Generate speech, clone and design voices, transcribe audio, make sound effects, images, and video, and build Story Studio audiobooks and podcasts with Fish Audio. | — |
| [Gleap](third_party/gleap/) | Triage tickets and reply to customers, manage contacts and CRM pipelines, write help center articles, and run surveys, emails, and outbound messages in Gleap. | — |
| [Shipbook](third_party/shipbook/) | Search app logs, read Loglytics classified errors and fired alerts, and check daily stats and release health in Shipbook. | — |
| [Process Street](third_party/process-street/) | Start and manage workflow runs, assign and update tasks, fill in form fields, record approvals, and edit data set records in Process Street. | — |
| [Oobit](third_party/oobit/) | Pay online with single-use Oobit virtual cards: check your balance and confirm each purchase in chat before a card is issued. | — |
| [Tomba](third_party/tomba/) | Find, verify, and enrich B2B email contacts, look up phone numbers and company data, and manage leads and credits with Tomba. | — |
| [Fair Value Calculator](third_party/fair-value-calculator/) | Look up fair value, quality scores, and buy rules for 40,000+ stocks, compare and screen them, check your portfolio and market valuation, and manage a watchlist. | — |
| [Emailit](third_party/emailit/) | Send transactional email, verify domains and DMARC, manage contacts, audiences, and segments, and run campaigns, automations, forms, and webhooks in Emailit. | — |
| [Formaloo](third_party/formaloo/) | Build forms with fields, logic, and themes, work with submissions, build apps and dashboards, and set up integrations in Formaloo. | — |
| [Templated](third_party/templated/) | Render images, PDFs, and MP4 videos from Templated templates, and manage templates, folders, uploads, and fonts. | — |
| [RedirHub](third_party/redirhub/) | Create redirects, branded short links, QR codes, and site migrations, connect domains and check DNS, and read click stats and access logs with RedirHub. | — |
| [Convirza](third_party/convirza/) | Report on calls and attribution, score agents, provision and route tracking numbers, send SMS broadcasts, and manage webhooks, users, and AI voice agents in Convirza. | — |
| [Leadspicker](third_party/leadspicker/) | Search and count B2B companies and people, import them into private prospect lists, and create draft outreach sequences in Leadspicker, without sending anything. | — |
| [Jepto](third_party/jepto/) | Query live ads, analytics, and search data for your clients, track KPIs and budgets, pause or enable Google Ads campaigns, and build reports in Jepto. | — |
| [ShortsIntel](third_party/shortsintel/) | Research short-form video niches, look up videos, creators, hashtags, and sounds, search Meta and TikTok ad libraries, and track what changes with ShortsIntel. | — |
| [Italic](third_party/italic/) | Search, recap, save, and edit your voice notes, manage settings and workflows, and approve or discard the drafts your workflows prepared in Italic. | — |
| [Evaboot](third_party/evaboot/) | Build Sales Navigator searches from a prompt, export leads and lists, find and verify emails, schedule recurring exports, and push leads to your CRM with Evaboot. | — |
| [Windsor.ai](third_party/windsor-ai/) | Query data from Google, Meta, TikTok, LinkedIn, and Microsoft ads, GA4, CRMs, and 350+ sources, run confirmed ad and social changes, and schedule exports with Windsor.ai. | — |
| [AdPlug](third_party/adplug/) | Read Google, Meta, LinkedIn, and Microsoft Ads performance, research keywords and competitor ads, and preview and apply campaign changes with AdPlug. | — |
| [The Drive AI](third_party/the-drive-ai/) | Find, read, and reorganize files across Google Drive, OneDrive, SharePoint, and Dropbox with undoable changesets, and share, request, and sign files in The Drive AI. | — |
| [easyPDF](third_party/easypdf/) | Edit PDF text with original fonts, compress, merge, split, rotate, protect, watermark, translate, and convert PDFs to Word, Excel, or PowerPoint with easyPDF. | — |
| [Keboola](third_party/keboola/) | Explore and query project data, build and run SQL transformations and flows, debug jobs, and manage Data Streams, data apps, and semantic models in Keboola. | — |
| [Phare](third_party/phare/) | Check and manage uptime monitors, heartbeats, incidents, maintenance windows, status pages, and alert rules in Phare. | — |
| [Grain](third_party/grain/) | Search meetings, notes, action items, and transcripts, pull company dossiers, deals, and coaching feedback, and create clips and stories in Grain. | — |
| [FacturaDirecta](third_party/facturadirecta/) | Find invoices and expenses, create draft invoices and estimates, record payments, reconcile bank transactions, and read payroll, tax forms, and reports in FacturaDirecta. | — |
| [Ambrook](third_party/ambrook/) | Read profit and loss, balance sheets, transactions, invoices, bills, and attachments, export reports, and search help articles in Ambrook. Read-only. | — |
| [InsertChat](third_party/insertchat/) | Triage the calls and chats your AI receptionist and chatbot handled, draft replies, look up leads, read reports, and add knowledge pages in InsertChat. | — |
| [Zarla](third_party/zarla/) | Build, edit, design, preview, and publish websites hosted by Zarla, from page blocks and SEO to logos and photos. | — |
| [Dadan](third_party/dadan/) | Search, edit, transcribe, translate, and share videos, generate meeting notes, track viewer analytics, and manage playlists, folders, and recording requests in Dadan. | — |
| [ContextQA](third_party/contextqa/) | Write, generate, and run browser, mobile, and API tests, investigate failures, analyze pull request impact, and reproduce bugs with ContextQA. | — |
| [Subbly](third_party/subbly/) | Manage products, bundles, subscriptions, customers, orders, invoices, coupons, inventory, and webhooks in your Subbly store. | — |
| [MailSlurp](third_party/mailslurp/) | Render emails on real clients, run inbox placement tests, manage sending connections and sender warmup, and look up API references with MailSlurp. | — |
| [Buzzfy](third_party/buzzfy/) | Read Instagram stats, comments, and DMs, research what goes viral in your niche, and publish, schedule, and reply after you approve, with Buzzfy. | — |
| [Signal House](third_party/signal-house/) | Send and track SMS and MMS, buy and release phone numbers, register and appeal 10DLC brands and campaigns, and check wallet spend in Signal House. | — |
| [LinqSender](third_party/linqsender/) | Check LinkedIn campaign status and skipped actions, read results and replies, manage people and the do-not-contact list, and prepare campaigns in LinqSender. | — |
| [Submagic](third_party/submagic/) | Caption and edit videos with Iris, cut YouTube videos into short clips, publish to social accounts, and read post performance with Submagic. | — |
| [Creative Claw](third_party/creative-claw/) | Generate and edit images, videos, and speech, edit media, manage brand themes, Characters, assets, and multi-shot films, and track credits with Creative Claw. | — |
| [PaidSync.ai](third_party/paidsync/) | Campaign management, keyword research, ad copy and bidding for Google Ads, Meta Ads (Facebook, Instagram), LinkedIn Ads and TikTok Ads. Also Microsoft Ads, Snapchat Ads and ChatGPT Ads, plus budgets, PPC audits, ROAS reporting, GA4 and Tag Manager, from Cursor. | — |
| [DealMachine](third_party/dealmachine/) | Search and export US properties, find owners and comparable sales, look up people, and enrich properties and contacts by address, APN, phone, email, or name with DealMachine. | — |
| [Pylon](third_party/pylon/) | Work with issues, accounts, contacts, knowledge base articles, and tasks in Pylon. | — |
| [Beacons](third_party/beacons/) | Work with your Beacons creator account: link in bio, store, media kit, email, affiliate links, analytics, and brand deals. | — |
| [parcelLab](third_party/parcellab/) | Configure parcelLab journeys, tracking pages, returns portals, and campaigns, look into orders, and query delivery analytics. | — |
| [Any.do](third_party/anydo/) | Find and create Any.do tasks, lists, and boards, set reminders, and check your connected calendars. | — |
| [Leadpages](third_party/leadpages/) | Create, edit, and publish Leadpages landing pages, sites, blogs, and ad campaigns. | — |
| [reap](third_party/reap/) | Turn long videos into short clips with captions, reframing, and dubbing, then schedule or publish them with reap. | — |
| [Raygun](third_party/raygun/) | Investigate errors, traces, and slow pages in Raygun, tie them to deployments, and look at customer sessions. | — |
| [TakeProfit](third_party/takeprofit/) | Write and validate Indie indicator scripts, manage alerts and watchlists, and run strategy backtests on TakeProfit (Charting.com). | — |
| [officina.it](third_party/officina/) | Read your officina.it workshop data: customers, vehicles, worksheets, quotes, invoices, and the calendar. Read-only. | — |
| [Buildy](third_party/buildy/) | Create, edit, preview, and publish websites, web apps, online stores, and sales funnels with Buildy. | — |
| [Reachkit](third_party/reachkit/) | Find B2B leads with verified emails, write sequences, launch and track cold email campaigns, and answer replies with Reachkit. | — |
| [getimg.ai](third_party/getimg/) | Generate and edit images, video, music, speech, and sound effects with your getimg.ai account. | — |
| [Bilance](third_party/bilance/) | Ask about your Bilance spending, budgets, recurring payments, and net worth, and tidy up your records. Never moves money. | — |
| [Apogee](third_party/apogee/) | Bulk-launch, manage, and analyze ads across many Meta, TikTok, and Snapchat ad accounts with Apogee. | — |
| [Cobl](third_party/cobl/) | Answer RFPs from your past bids, get deal and account context, prepare proposals and follow-ups, and keep the CRM current with Cobl. | — |
| [Loot](third_party/loot/) | See your Loot line of credit: available credit, upcoming payments, and recent activity. Read-only. | — |
| [Smartlead](third_party/smartlead/) | Manage Smartlead cold email campaigns, leads, mailboxes, inbox replies, and analytics. | — |
| [Whatsable](third_party/whatsable/) | Send WhatsApp messages and templates, manage chats, contacts, broadcasts, and AI agents, and read analytics with Whatsable. | — |
| [Acquisity](third_party/acquisity/) | Run Acquisity cold email campaigns, the AI SDR inbox, lead search, and CRM. | — |
| [PremiereCopilot](third_party/premierecopilot/) | Edit your open Premiere Pro or DaVinci Resolve timeline: cuts, captions, reframing, effects, titles, rough cuts, and viral clips. | — |
| [Planoly](third_party/planoly/) | Plan, create, schedule, and analyze social posts, and manage media, brand voice, the Instagram inbox, and automations in Planoly. | — |
| [Parloa](third_party/parloa/) | Review, edit, test, and compare Parloa AI agents, simulations, evaluations, and knowledge. | — |
| [ProSocial](third_party/prosocial/) | Check and rewrite messages for warmth and competence, audit first impressions, and pull people skills tactics. | — |
| [usercall](third_party/usercall/) | Run voice and text interviews with real users from Cursor, and get themes and real quotes back. | — |
| [Twelfth](third_party/twelfth/) | Ask about the products, suppliers, sales, inventory, pricing, projects and actions you are allowed to see in your Twelfth workspace. | — |
| [FYN](third_party/fyn/) | Read-only personal finance for AI agents: budgets, receipts, net worth, and bills. | — |
| [SiteWarming](third_party/sitewarming/) | Manage your SiteWarming domain portfolio in plain language: domain reports, warming status, guided launches, tracked domains, and DNS setup. | — |
| [VeriActa](third_party/veriacta/) | Get the official text of EU and national law, read from each government's own source, quoted in full with its citation. | — |
| [Spiderlook](third_party/spiderlook/) | Research rivals using your Spiderlook projects, stored posts, ads, website evidence, metrics, signals, and sales battlecards. | — |
| [Lufthaven](third_party/lufthaven/) | Live flight status, airport security wait times, Starlink Wi-Fi checks, and Google Flights fare search. | — |
| [PlaneWX](third_party/planewx/) | Weather decision support for general aviation pilots: WX Scores and briefings for your flights, scored against your own aircraft and personal minimums. | — |
| [REPSLog](third_party/repslog/) | Log and review work hours for Real Estate Professional Status (REPS) and short-term rental material participation. | — |
| [Publora](third_party/publora/) | Draft, schedule and publish social media posts on LinkedIn, X, Instagram, Threads, TikTok, YouTube, Facebook, Bluesky, Mastodon and Telegram. | — |
| [Fitnito](third_party/fitnito/) | Gym software for independent gyms and studios. Run your schedule, members and bookings from chat. | — |
| [Juicer](third_party/juicer/) | Find social posts across networks, create and moderate social feeds, read feed analytics, and schedule posts on your connected channels. | — |
| [Masonry](third_party/masonry/) | Make AI videos in your own Masonry workspace: short reels, UGC-style product ads, captioned shorts, voiceovers and music, plus images. | — |
| [Instafill.ai](third_party/instafill/) | Fill any PDF form from your files, saved profiles, or a few lines of text, search your form library, and download the finished document. | — |
| [Perigon](third_party/perigon/) | Search, monitor, and analyze the world's news in real time. | — |
| [LeanScaper](third_party/leanscaper/) | Ask about your huddles, LeanBoards, LeanDocs, customers, and jobs in LeanScaper, and create, update, or move cards. | — |
| [17TRACK](third_party/17track/) | Track a package by number and see its latest carrier scan, including the time and location when available. | — |
| [Receiptor AI](third_party/receiptor-ai/) | Get your receipts and invoices ready for your accountant. | — |
| [PPC.io](third_party/ppc-io/) | Postclick audits the landing page your ads send people to and tells you what to change on it. | — |
| [Tripsy LLC](third_party/tripsy/) | Tripsy connects AI assistants to your travel plans. | — |
| [Proofsource](third_party/proofsource/) | Proofsource shows how AI answer engines (ChatGPT, Claude, Perplexity, Google AI Overviews and more) answer your buyers' questions: whether they name your brand, which competitors they recommend instead, which sources they cite, and whether the fixes you ship move those numbers. | — |
| [Sleek](third_party/sleek/) | Sleek designs real, editable mobile app screens from a plain-language brief. | — |
| [Gloriads](third_party/gloriads/) | Ask Grok about your Amazon Ads: spend, sales, ACOS, campaigns, keywords, search terms and rules across every marketplace. | — |
| [JET](third_party/jet/) | JET city mobility: ask how to get from A to B and get a door-to-door route with a JET shared e-scooter on a live map, with time and price. | — |
| [TrendWidget](third_party/trendwidget/) | Live trending searches for Korea, the US and Japan, refreshed about every 10 minutes, with a short summary of why each keyword is trending, related news and breaking headlines. | — |
| [Connecteam](third_party/connecteam/) | Connecteam is the employee management app built for deskless teams. More than 100,000 businesses of all sizes worldwide use it to schedule shifts, track hours, communicate with employees, and much more, all in one app.  Connect your account and ask Grok about your team in your own words. See who's off next week, get a breakdown of hours by employee, or find out who clocked out today without submitting their daily checklist. Grok can combine several reads in one answer.  Only Connecteam account owners can connect the plugin. It's read-only and can't create, change, or delete anything in Connecteam. It uses your existing Connecteam permissions, so it can only access information you already see.  Sign in with your Connecteam account and approve access. You can disconnect at any time. | — |
| [Ordalie](third_party/ordalie/) | Free global legal-entity, person, IP and real-estate KYC/KYB intelligence across 28 national company registries (24 instant-search + 4 on-demand) and global GLEIF LEI (200+ countries), 8 global sanctions and cross-debarment lists (including World Bank & Canada SEMA), EU ESMA financial licenses and sanctions, US SEC EDGAR/Form D/FDA recalls, EU TED & FR BOAMP procurement, official PEPs and ICIJ Offshore Leaks. | — |
| [CheckMyAds](third_party/checkmyads/) | Audit Google Ads accounts, find wasted spend and make changes from chat. | — |
| [Hexby](third_party/hexby/) | Describe an app, page, or component, and Hexby turns your ideas into interactive designs you can explore and refine. | — |
| [Dotsy](third_party/dotsy/) | Build and publish websites from chat. | — |
| [Leapio](third_party/leapio/) | Go-to-market analytics that drive revenue and action, not just insights. | — |
| [HuMetric](third_party/humetric/) | HuMetric connects opted-in professionals with recruiters, starting with semiconductor and tech talent in Taiwan. | — |
| [SimpleDock](third_party/simpledock/) | SimpleDock is dock appointment scheduling for warehouses, distribution centers, and 3PLs. | — |
| [Eclincher](third_party/eclincher/) | Eclincher connects Grok to your full social media stack: publishing, unified inbox, and analytics across all major networks, including Facebook, Instagram, LinkedIn, X, and YouTube. | — |
| [Minds](third_party/minds/) | Build synthetic Audiences and run Studies for concept testing, message testing, and segment comparison with Minds. | — |
| [AiApply](third_party/aiapply/) | Job search with AiApply: find jobs, review matches, track applications, and set up Auto Apply from chat. | — |
| [Snippet](third_party/snippet/) | Snippet helps creators review brand deals, sponsorship rates, and brand email through their connected Snippet account. | — |
| [OneUp](third_party/oneup/) | OneUp is a social media scheduling tool. | — |
| [Helpdesky](third_party/helpdesky/) | A helpdesk app for customer support and software documentation for apps and sites. | — |
| [Revensi LLC](third_party/revensi/) | Build your next AI agent from a blueprint. | — |
| [AgentMash](third_party/agentmash/) | AgentMash lets a person search the posts they saved on X, LinkedIn, Instagram, Reddit, YouTube, and Facebook. | — |
| [Memoket](third_party/memoket/) | Memoket is an AI voice recorder and companion app that turns meetings and conversations into transcripts, summaries, briefs, and action items. | — |
| [Daydream](third_party/daydream/) | Describe a song and Daydream makes it: an original instrumental, up to two minutes, in the genre, mood, tempo and key you ask for, or a seamless loop for a game level. | — |
| [Section Store](third_party/section-store/) | Build Shopify bundles and cart drawers in Section Store from chat. | — |
| [Morel](third_party/morel/) | Morel is a social food app (morel.app). | — |
| [Nonito](third_party/nonito/) | Nonito is a customer engagement platform for e-commerce brands (WhatsApp, SMS and email). | — |
| [noticed](third_party/noticed/) | noticed brings together who you know, your relationship history, and who on your team can make an introduction. | — |
| [Versatly](third_party/versatly/) | Trustline Sign is e-signature for AI agents and people. | — |
| [SOTA2](third_party/sota2/) | Find and compare AI solutions by industry and task. | — |
| [ASINRating](third_party/asinrating/) | ASINRating is a read-only MCP connector that gives AI agents structured Amazon shopping intelligence: Top-100 BSR rankings, product profiles, price and price-change history, category briefs, and side-by-side comparisons across core subcategories. | — |
| [GroceryPulse](third_party/grocerypulse/) | Compares a grocery list across Canadian chains in 16 cities (all 10 provincial capitals), with dated prices, coverage and links to each store's own product pages. | — |
| [Salsmart](third_party/salsmart/) | Search Israeli supermarket prices by Hebrew or English name, manufacturer or exact barcode. | — |
| [Podtyper](third_party/podtyper/) | Turn a Spotify, Apple Podcasts, YouTube, or direct audio link into a transcript. Podtyper labels who spoke when and infers speaker names. Track progress, search transcripts and read timestamped excerpts and saved insights. | — |
| [Runneth](third_party/runneth/) | Runneth is Motion's creative strategy teammate. Connect it and your assistant hands off any question that depends on your brand's ads, so you get answers from your real results instead of general advice. | — |
| [Polymarket](third_party/polymarket/) | Live Polymarket data in your agent: search markets and events, check current odds, order books, price history, trades, top holders, leaderboards and comments. Read-only, no account needed, and it never places trades. | — |
| [Snaplii](third_party/snaplii/) | Pay and save with Snaplii, a pre-funded account with user-controlled permissions and spending limits. Authorize AI spending without sharing your credit card and save an extra 5-10% through gift cards from 500+ brands in Canada and the US. | — |
| [AgentLine](third_party/agentline/) | AgentLine gives your AI agent a real phone number. From Grok Bot or Cursor, the agent can create voice agents with custom prompts and voices, buy and release numbers, place outbound calls, answer inbound calls automatically, read transcripts and inbound SMS, and receive call events by webhook or polling. Docs: https://docs.agentline.cloud | — |
| [AskEdith](third_party/askedith/) | AskEdith helps families find care for an aging parent. Tell it a city and what you need, and it shows nearby assisted living, memory care, nursing homes, home care agencies, rehab after a hospital stay, elder law attorneys, hospice and other senior care services. Each result has ratings, an address, a phone number and a website. It covers more than 1 million providers across the US, is free, and needs no sign-up. | — |
| [Nubank (Nu Pagamentos S.A.)](third_party/nubank/) | Nubank for Agents lets eligible Nubank customers in Brazil ask about their account and credit card activity and request supervised Pix payments. Customers review and approve each payment in the Nubank app. The connector cannot authorize or execute a transfer. | — |
| [Ajel](third_party/ajel/) | Search and explore breaking Saudi, regional, and global news from Ajel in 10 languages. Access the latest headlines, search published articles, explore Saudi government service guides, and retrieve original source links. Free, read-only access with no registration or API key required. | — |
| [Find Your Great](third_party/find-your-great/) | Find Your Great gives you private feedback and coaching, drawn from your actual work. It reads your meetings and messages each day, takes meeting notes with no bot joining the call, and tells you what's working and what's holding you back, each point linked to its source. This connector lets your assistant read that record: "I was told I don't push back enough. Does my work show that?", "What did I do last week?" It reads your activities, meetings, feedback and job search. | — |
| [Productboard](third_party/productboard/) | Search and update Productboard features and roadmaps, read and edit specs and documents, and log customer feedback. | — |
| [Spiking](third_party/spiking/) | Spiking gives Grok read-only access to US stock filing data: institutional fund moves from SEC 13F filings, open-market insider trades from Form 4, the Holy Grail portfolio aggregated from top funds, a single ticker's smart-money picture, and Spiking's ticker alerts. Ask "Which funds added NVDA last quarter?" or "Show insider buys over $1M this month". The tools only read data and cannot trade or change accounts. Sign-in is OAuth with a Spiking login. Market information only, not investment advice. | — |
| [3GPP Scout](third_party/3gpp-scout/) | Search 3GPP specifications, TDocs and meeting decisions, with spec number, version and clause on every excerpt. Follow a spec or topic and read its updates. | — |
| [Shiftbrook](third_party/shiftbrook/) | Run your staff rota from Grok Bot. Ask who's working, who's off or late, what leave, swaps and timesheets are waiting, and ask for changes like "Put Jo on Friday 9 to 5" or "Approve Amy's leave". Every change is shown as a preview first and saved only after you say yes. For Shiftbrook owners, admins and managers, on every plan including Free. | — |
| [MoneyCoach](third_party/moneycoach/) | Securely connect your bank accounts in the EU and US with MoneyCoach. Ask about your own spending, bills, budgets, savings goals and net worth through 12 read-only tools. | — |
| [MemoRing](third_party/memoring/) | Search the meetings, conversations and voice memos recorded with your MemoRing smart ring: transcripts, summaries, follow-ups and saved memories. Read-only. Sign in with your MemoMind account. | — |
| [Everyn](third_party/everyn/) | Run AI workflows across entire datasets from Cursor. Use Everyn to enrich, classify, research, and transform CSV rows, monitor runs, and export structured results. | — |
| [Blotato](third_party/blotato/) | Blotato helps creators, marketers, and businesses manage their social media. In one conversation, organize a week of scheduled posts, coordinate publishing schedules across connected social accounts, and review publishing status. | — |
| [Wander.com](third_party/wander/) | Search vacation homes on Wander, check availability, and estimate the price of a stay. Booking and payment happen on wander.com. | — |
| [Molecular Pour](third_party/molecular-pour/) | Molecular Pour is a drink library built on flavor chemistry: each ingredient is mapped to its aroma compounds, and drinks bring together ingredients that share or complement them. | — |
| [Relevé de Compte](third_party/releve-de-compte/) | Compare les produits bancaires proposés en France avec des chiffres à jour, en euros pour votre cas : livrets d'épargne, crédits immobiliers et à la consommation, assurance de prêt, frais d'assurance-vie et de PER, cartes bancaires. Les pages officielles des établissements sont relues en continu ; chaque offre porte la date de son relevé et le lien de sa source. Lecture seule, sans compte ni connexion, aucune donnée personnelle demandée. Indique aussi l'offre en tête d'un comparatif et le lien pour être prévenu gratuitement quand elle change. | — |
| [GuruWalk](third_party/guruwalk/) | Find and book free walking tours (pay-what-you-want, led by local guides) and paid activities, tickets and day trips in 1,000+ cities. Search a city, check live availability for a date, time and group size, read itinerary, languages, meeting point and verified reviews, and get a booking link to guruwalk.com. Read-only, no sign-in needed. | — |
| [HowBridge](third_party/howbridge/) | HowBridge (好運器, 0523.tw) ships consolidated parcels from our Shenzhen warehouse in mainland China to Taiwan. This plugin gives Grok read-only access to our public tools: China-to-Taiwan shipping fee estimates (sea express and air), Taiwan import tax estimates, Taiwan CCC tariff code lookup with import rules, product-to-tariff-code suggestions, Taiwan simplified customs declaration rules, and HCT oversize fees for the Taiwan last mile. No sign-in, no personal data. Results are estimates; final amounts follow Taiwan Customs and the weighed parcel. | — |
| [Ditty Cards](third_party/ditty-cards/) | Find the right animated e-card from Ditty (ditty.studio), and the right words to go with it. Say who it's for and the occasion, and it shows matching cards as previews: a 3D character dancing to a song, some singing along. Pick one, get help writing a short message, and get a private link with the card, names and message already filled in. Free to use, no account needed, and nothing is bought or sent from the chat. | — |
| [GrowPulse](third_party/growpulse/) | GrowPulse turns greenhouse climate into agronomic decisions. Connect your GrowPulse account to ask about climate, VPD, irrigation, harvest vs. projections, packing, crop health, phenology and labor, and get answers from your own greenhouse data. Read-only access (OAuth 2.0 with PKCE); each account only sees the greenhouses and modules it can access in GrowPulse. | — |
| [Sunčani Hvar](third_party/suncani-hvar/) | Search Sunčani Hvar hotels on the island of Hvar, check live availability and get price quotes with direct booking links. Read-only, no login needed. | — |
| [Desert Luxury Estates](third_party/desert-luxury-estates/) | Find live availability and all-inclusive prices for luxury vacation homes with private pools in Palm Springs, Palm Desert, Rancho Mirage, Indian Wells and La Quinta, direct from Desert Luxury Estates. Search homes by dates, guests, city, bedrooms or pets, see home details, amenities and photos, and get an itemized quote for one home and dates with a link to book direct. Read-only, no sign-in. | — |
| [Expandeo.com](third_party/expandeo/) | Expandeo.com is a price comparison service for e-shops in 22 countries in Europe and in the United States. Connect it to your AI assistant and ask: search products by name, model, brand or barcode (EAN), filter by price, e-shop, brand, size or color, see offers sorted from the cheapest (incl. price per kg, liter or piece), compare products, find cheaper alternatives and check the price history to see if the current price is a good deal. Prices come from e-shop feeds, usually updated daily; links lead to the e-shop. Sorted by price, never by payment from e-shops. Free, read-only, no account. | — |
| [FastExpert](third_party/fastexpert/) | FastExpert helps home buyers and sellers find the right real estate agent and explore homes across the United States. | — |
| [Brain Memory](third_party/brain-memory/) | Long-term memory shared across your AI tools. It remembers your decisions, preferences and lessons, with your consent, and recalls them in Grok, ChatGPT, Claude and Cursor, so you never re-explain yourself. | — |
| [SecondInbox](third_party/secondinbox/) | Give your AI assistant its own temporary email (temp mail). It creates disposable inboxes, waits for new emails and reads them to you. | — |
| [Affogato AI](third_party/affogato-ai/) | Affogato is a creative studio for AI images, video and audio. Describe what you want and Affogato makes it: images from a prompt, image edits, short videos from a prompt or an image, voiceovers in library voices, and product photos placed into ad scenes. It gives access to 120+ image, video and audio models through one account, and everything is saved to your Affogato library. Requires an Affogato account; generations use the credits of the connected workspace. | — |
| [Tovel AI](third_party/tovel-ai/) | Connects your assistant to the meeting recordings in your Tovel account. Search recordings and transcripts, read existing summaries, decisions and risks, and review action items, with links back to the original recording. Read-only: it cannot record, upload, send messages, change tasks or delete anything. Access follows your Tovel workspace role and the permissions you approve. Requires a Tovel account with a subscription that includes assistant connections. | — |
| [Clappie](third_party/clappie/) | Clappie is a teleprompter app for iPhone and Android. Ask Grok for a script and it lands in the app split into scenes, with the lines to say and the shot notes, ready to read next to the front camera. Before a take you can share one still of a scene with Grok for 10 minutes; Grok compares the shot with the notes and can suggest a change, which you accept or ignore in the app. Clappie generates no images, video or audio, strips location data from the still and deletes it within 5 minutes after the share ends. Sign in with your email; a new email gets an account. | — |
| [Filify](third_party/filify/) | Creators on Filify ask about their own campaigns in plain language: which ones they're approved on, their tracking links and discount codes, their gift cards and what the brief asks them to post. Read-only, and each creator sees only their own data. | — |
| [Opendoor](third_party/opendoor/) | Opendoor helps you understand your home value, compare selling options and plan the cost of your next home. Get an estimated home-value range for your U.S. property, compare selling traditionally with selling to Opendoor, and estimate what you could walk away with with either option. Explore how your sale proceeds could fund your next purchase and estimate mortgage rates and monthly payments based on your assumptions. Ask product and process questions with answers from the Opendoor Help Center. | — |
| [BigCommerce](third_party/bigcommerce/) | Run your BigCommerce stores with a conversation. You can ask "Do we have this in stock?" or "Can you update this product description?" and get right to work. Connect your store to find and update products, check inventory, and look up orders and customer details. Whether you're refreshing your catalog before a sale or answering a customer's question about an order, you can take care of it. | — |
| [Y Combinator](third_party/y-combinator/) | The official Y Combinator MCP server. Sign in with a YC account to search the YC company directory, Startup Library, blog, launches, meetups, and jobs. YC founders and eligible YC startup staff also unlock Bookface and YC Agent tools (founder directory, warm intros, hiring, and company tools), scoped to their account permissions. | — |
| [Boom Pay](third_party/boom-pay/) | Connect Boom, the leasing operating system, to work with your leasing data in plain language. Search leads and properties, track showings and applications, and analyze conversion, listing performance and calls across one property or a whole portfolio. | — |
| [Chartd](third_party/chartd/) | Find public Chartd events in the US and Canada. Compare venues and local times on event cards, then open a listing for details and admission options. No Chartd sign-in is needed. The connector is read-only. | — |
| [CheapestInIndia](third_party/cheapestinindia/) | Shopping search and price tracker for India. Search products across 200+ Indian online stores, see recent price drops, check price history and compare prices. Results appear as product cards with links to the store. Read-only, with no account or sign-in. | — |
| [CodeKagu](third_party/codekagu/) | CodeKagu is an AI code reviewer. This connector lets developers look up saved GitHub pull request reviews, see which commit was reviewed, and understand findings alongside PR discussions, repository documentation, and team rules. Users sign in to CodeKagu and choose which repositories to share. | — |
| [Convoke](third_party/convoke/) | Convoke gives your agent access to an up-to-date biopharma intelligence database of drug development programs, their clinical trials and upcoming catalysts. | — |
| [Emma](third_party/emma/) | Ask Emma about your accounts, spending, budgets, subscriptions and savings. Connect your Emma account to get read-only answers based on your financial data. Available with Emma Plus, Pro and Ultimate, including eligible free trials. | — |
| [Flinger](third_party/flinger/) | Your AI builds it. Flinger runs it. Put your website or web app your AI assistant just built online, without leaving the conversation. Ask your assistant to publish your project and Flinger uploads it and returns a live web address. It also checks status and usage, updates apps in place, downloads the latest deployed code, and offers a design guide and review. No signup is needed to try it, and secrets like .env files are never uploaded. | — |
| [GestãoClick](third_party/gestaoclick/) | Ask about your GestãoClick ERP data in plain language: customers, products and stock, sales, quotes, service orders, purchases, receivables, payables and invoices, with sign-in through your GestãoClick account. | — |
| [HotelPrice](third_party/hotelprice/) | Compare indicative hotel prices for your whole stay, check property details and open HotelPrice with your dates and guests to confirm availability and book. | — |
| [MindMention](third_party/mindmention/) | MindMention helps brands and marketing agencies monitor AI search visibility, analyze competitor mentions and citations, audit websites, and discover opportunities to improve their AEO and GEO strategies. Its MCP server gives authenticated users access to their brand data and research workflows. | — |
| [Open Academy](third_party/open-academy/) | Open Academy is a free, open-source MCP for learning. Connect it to your AI chat and ask it to teach any subject. It checks what you already know, teaches step by step, and brings reviews back so what you learn sticks. You can study a ready-made course or build one from a textbook or your notes. | — |
| [Surrounders](third_party/surrounders/) | Find and book local services from independent Pros and local businesses: massage, cleaning, personal training, yoga, beauty and more. Ask in your own words with a service, a town, a day, a language or a budget, see prices and free times, and get a link to book on Surrounders. Every service is paid in person. Read-only, no sign-in. | — |
| [Tenured](third_party/tenured/) | Tenured gives AI agents current, cited lessons and practitioner playbooks across product, design, marketing, sales, engineering, and video. | — |
| [TravelDeals](third_party/traveldeals/) | TravelDeals helps travelers decide where and when to stay using dated hotel price records. They can check a city's least expensive months, find destinations within a nightly budget, compare hotels on the same stay basis and find lower-priced check-in dates. Each result links to a TravelDeals price report. Travelers can check current prices and terms on the website. The app only reads published measurements. It cannot check availability, hold rooms, sign users up, book or take payment. | — |
| [Trip.com](third_party/trip-com/) | Looking for your next flight? Search and compare flights directly in Grok with Trip.com! Whether you have specific dates in mind or flexible travel plans, explore fares and find a flight that fits your schedule and budget. | — |
| [UpSmith](third_party/upsmith/) | UpSmith runs AI agents for home-services shops (HVAC, plumbing, electrical). This plugin lets shop owners and staff use Grok to operate their UpSmith agents. | — |
| [Wonder](third_party/wonder-film/) | Answers how-to questions about AI filmmaking from Learn on Wonder, the home of modern filmmaking. Ask how to direct an AI film shot by shot, keep characters consistent, make footage feel cinematic, or make anime, ads and trailers, and get the masterclass, session or Jam that covers it, with a link to watch it free on joinwonder.film. Read-only, no sign-in. | — |
| [Wren](third_party/wren/) | Wren gives Grok handwriting. Ask it to write a page for your notebook, draw a diagram, sketch a graph, or work through a problem step by step, and Wren puts it in your notes as real ink, the kind you can edit, move, and write on top of. It even handles Arabic handwriting, right to left, with the letters joined up properly. You connect your Wren account once, then you can create notes, find old ones, and keep everything organized from inside Grok. It works on iPad and on the web, and it is already listed in the official MCP Registry as ai.wrenapp/wren. | — |
| [Tally](third_party/tally/) | Create, edit, and analyze free forms directly inside Grok, with the Tally plugin. Simply describe what you need, and Tally builds a complete form with the right questions, structure, logic, and design: surveys, quizzes, registration and application forms, contact forms, event signups, and more. | — |

## Add these servers yourself

These servers require provider-specific endpoint, registration, redirect, or secret configuration before use. Read each row and verify those requirements first. Where the provider requires your own OAuth app, register `http://localhost:8787/callback` as its redirect URI. The commands below are templates for manually registered clients; when the selected endpoint supports dynamic client registration for Claude Code, omit the explicit client ID and any unnecessary secret. A plugin cannot hold a client secret. These recipes do not establish connectivity or authenticated tool coverage.

| Server | Why | Command |
| --- | --- | --- |
| leadconnector | Both ports qualification-only: source documents DCR/PKCE but supplies the client-specific https://services.leadconnectorhq.com/mcp/cursor/v2 URL. Native registration/callback and operation support are unqualified; do not expose that Cursor-v2 endpoint or invent/borrow the separately configured highlevel universal endpoint. Preserve multi-account selection, approved scopes/features and discover/describe-before-execute; the evolving operation catalog includes messages, payments, deletions, publication and workflow enrollment, so exact account/record/payload/recipient/amount approval is required. Grok confirmation/preview promises are not native enforcement proof. | `No command: qualify native client registration and redirect support first.` |
| liftplan | Both ports qualification-only at https://api.liftplan.app/mcp: source states OAuth and no client ID/key but does not establish DCR/CIMD or supported native registration/callback. Do not invent credentials or an automatic connection. Preserve per-user read-only versus write consent, remaining daily read/write limits and sensitive workout/profile/HRV data. Logging/importing/editing/deleting sessions and creating/updating plans require explicit scope; estimated 1RM and recovery suggestions are not medical guarantees. | `No command: qualify native client registration and redirect support first.` |
| luma | Both ports qualification-only at https://mcp.luma.com: source uses OAuth 2.0 CIMD plus PKCE S256, not a documented DCR recipe. Qualify actual native client-metadata/redirect support without borrowing Cursor identity or inventing credentials. Preserve host/calendar permissions and sensitive guest/contact data; sending invitations/blasts/newsletters, RSVP decisions, event/ticket/coupon changes, calendar memberships/admins, public-profile changes and publication require exact target/content/cost authority. Public discovery and drafts never authorize those writes. | `No command: qualify native client registration and redirect support first.` |
| mailchimp | Both ports qualification-only: source describes OAuth but does not establish supported native client registration, DCR/CIMD or callback acceptance. No automatic connection or executable recipe is supplied; invent neither credentials nor registration support. Qualification-only manual setup; source endpoint https://mcp.mailchimp.com/mcp is provenance, not an enabled native connection. Source describes OAuth but supplies no DCR/CIMD or supported native-client registration evidence. Qualify the actual native client/callback before sign-in without invented credentials or Cursor identity; otherwise stop provider actions and report incomplete setup. Select the intended Mailchimp account; Read is on, Write and Send off by default and access remains limited by user role (Viewer stays read-only). Permission changes require disconnect/reconnect; some clients reauthenticate about hourly and permission choices are not carried over. Separate audience/segment/draft writes from test sends and scheduling; show exact changes and recipients/content and obtain approval before each write/send. Store data requires a connected e-commerce store; preserve contact/report confidentiality. Source preview claims do not prove a native confirmation UI. | `No command: qualify native client registration and redirect support first.` |
| realanalytica | Both ports qualification-only: source describes OAuth but does not establish supported native client registration, DCR/CIMD or callback acceptance. No automatic connection or executable recipe is supplied; invent neither credentials nor registration support. Source endpoint https://www.realanalytica.com/mcp. Source describes OAuth but its README stops at the MCP heading; it does not document DCR/callback, individual tools or detailed consent. Qualify the actual native registration and runtime capabilities without invented credentials or schemas. Contact/transaction/task/note/list/sequence edits and communications/Atlas actions depend on account and selected permissions; reads do not authorize changes or sending. Preserve customer/CRM confidentiality and exact communication approval. | `No command: qualify native client registration and redirect support first.` |
| stealthcrx | Both ports qualification-only: source describes OAuth but does not establish supported native client registration, DCR/CIMD or callback acceptance. No automatic connection or executable recipe is supplied; invent neither credentials nor registration support. Source endpoint https://mcp.stealthcrx.com/mcp. Source describes per-user OAuth without a required client ID/API key; qualify actual native registration/callback rather than infer a DCR implementation. Read only jobsites permitted to that account, findings within requested dates/filters and daily reports. Keep report_url as evidence, protect site/customer information, and do not infer write, live safety-assurance or incident-response capability. | `No command: qualify native client registration and redirect support first.` |
| crimson-health | First-party endpoint but source is Grok-only and requires PKCE+CIMD, not DCR; establish actual native CIMD support/client metadata before any recipe, never copy https://cursor.com/oauth/mcp-client.json. Preserve per-category health.medications/wearables/labs/goals/journal consent, journal reads/writes off by default and separate health.journal.write approval; no prescription changes, ordering or care-team messaging. Sharing sends medical data to the assistant provider, Crimson cannot erase that copy, and revocation only stops future access. | `No command: qualify native client registration and redirect support first.` |
| nansen | OAuth 2.1 PKCE uses CIMD at idp.nansen.ai; qualify actual native client-metadata/redirect support rather than inventing DCR, credentials or a replacement endpoint. The 13 data tools are read-only and spend API credits; 3 zero-credit feedback tools send reports and need explicit permission. Nothing trades, signs or moves funds. | `No command: qualify native client registration and redirect support first.` |
| prosocial | Source establishes OAuth 2.1 PKCE/openid/people_skills:read but not native DCR/CIMD registration; qualify it without invented credentials and retain the one personalize-with-prosocial skill in both ports. Disclose unsupported app-only PSI panels; preserve sharing switches (Writing Fingerprint off by default), membership upgrade_required fallback and explicit goal/observation writes. Personalization may not change facts/safeguards or infer protected traits, diagnoses, employability or private coach-transcript access. | `No command: qualify native client registration and redirect support first.` |
| relay | No DCR: CIMD and audience-bound resource=https://mcp.relayfi.com/mcp; qualify the native client identity and a supported HTTPS callback, since localhost/127.0.0.1 redirects are WAF-blocked and Cursor metadata identity cannot transfer. Admin consent selects organizations; 17 documented tools are read-only, so do not request advertised contact/invoice write scopes. Every call needs an intent of 1–500 characters, non-org-list calls need discovered organizationId, and statement signed URLs are sensitive/short-lived. | `No command: qualify native client registration and redirect support first.` |
| rho | Source establishes hosted OAuth but not DCR/CIMD or supported native client registration; qualify actual native registration/redirect/scopes rather than inventing credentials. The listed account/transaction/statement tools read data, but the evolving surface is not guaranteed read-only; require exact recipient, amount and details for any actually granted payment/transfer/card write. Preserve sensitive statement and counterparty data. | `No command: qualify native client registration and redirect support first.` |
| zendesk | Explicitly no DCR or CIMD: Zendesk pre-registers clients and source OAuth runs server-side, so qualify a provider-supported native client/redirect without inventing credentials. Requires Zendesk Bridge enrollment in Admin Center > AI > External AI; enrollment is not native client acceptance. Requires Bridge Open EAP/admin External AI enablement, subdomain and agent sign-in, read/write scopes and actual agent role/plan permissions. Drafts remain separate from irreversible ticket updates and public replies, each requiring exact approval. | `No command: qualify native client registration and redirect support first.` |
| apero | Both ports: qualification-only manual setup at https://api.aperoreserve.com/mcp. Source explicitly leaves transport, auth, DCR, redirects and tools unverified; invent neither client credentials nor a working recipe. Requires a restaurant account and monthly subscription per location; preserve sensitive guest names, telephone numbers, allergies and preferences. | `No command: qualify native client registration and redirect support first.` |
| artlist | Both ports: qualification-only manual setup at https://mcp.artlist.io/mcp. Source documents sign-in but does not establish DCR or native registration; do not invent credentials. AI generation spends Artlist credits: inspect balance/cost and obtain generation authority; preserve licensed-catalog distinctions. | `No command: qualify native client registration and redirect support first.` |
| bill | Adopt BILL 1.0.2 production URL https://gateway.prod.bill.com/ai-mcp-server/v1 and new wordmark. New source explicitly makes access read-only under the signed-in user permissions: remove stale create/approve/pay capability claims. Keep qualification-only CIMD/PKCE setup; production migration does not establish native client-metadata support or enable DCR. | `No command: qualify native client registration and redirect support first.` |
| capital-one-shopping | Both ports: qualification-only manual setup at https://connector.capitaloneshopping.com/mcp. OAuth metadata, DCR, redirects and tools were unprobed; no invented registration recipe. Requires a free US account; all advertised tools are read-only, with checkout, purchase, returns and rewards redemption remaining on merchant/provider sites. | `No command: qualify native client registration and redirect support first.` |
| shopback | No DCR; source uses ShopBack's pre-registered Cursor client ID and server-side OAuth, so require a supported native client/redirect rather than copying it. Preserve member-market eligibility, scopes, image/promo writes, non-idempotent trip creation including search_products/search_by_image, verbatim disclosures and no automatic retries; checkout remains external. | `No command: qualify native client registration and redirect support first.` |
| webex | DCR, redirect handling and tools were explicitly unverified; native setup may require a registered Integration or static bearer token. Require paid account, Control Hub Agentic Apps admin enablement, spark:mcp plus relevant product scopes, and exact message/file/meeting write approval. | `No command: qualify native client registration and redirect support first.` |
| xero | Source moves to hosted read-only MCP through Cursor's Xero OAuth app; absent credentials do not establish native DCR support. Retire maintained npx/Custom Connection/payroll/write claims, verify native registration and consent scopes, preserve organization selection, and leave installed user configuration untouched. | `No command: qualify native client registration and redirect support first.` |
| front | Front 1.1.1 removes credential fields because Cursor now supplies its OAuth client and scope. This does not establish DCR or a native client. Qualify current provider-supported registration and exact native redirect before proceeding; no command is supplied meanwhile. Preserve feature:mcp, separate read/write/send permissions, reconnect after permission changes, teammate/inbox ACLs and rate limits. Confirm exact recipients/content before sending. | `No command: qualify native client registration and redirect support first.` |
| expensify | Source availability is labeled Grok-only despite a first-party PKCE/DCR endpoint. Qualify actual Claude Code registration, redirect and tool access before using this conditional template. Search expenses/reports within approval/admin permissions only; no submissions, approvals, edits, cards or money movement. | `claude mcp add-json expensify '{"type":"http","url":"https://www.expensify.com/mcp","oauth":{"callbackPort":8787,"scopes":"mcp:tools"}}'` |
| redo | DCR permits only allowlisted redirects; the source explicitly includes http://localhost:8787/callback. Use this fixed-port conditional template only after actual native registration is qualified. Preserve store permissions, ready-state return drafts, async polling, non-idempotent analytics quotas, expectedRevision, risk acknowledgements, confirmLiveChange, shipping quote/idempotency and human-entered secrets. Sanitized feedback requires user permission. | `claude mcp add-json redo '{"type":"http","url":"https://mcp.getredo.com/mcp","oauth":{"callbackPort":8787}}'` |
| mixpanel | Select the organization's US (mcp.mixpanel.com), EU (mcp-eu.mixpanel.com), or IN (mcp-in.mixpanel.com) host; never infer or switch residency. Provider supports PKCE/DCR, so omit explicit client credentials when supported by the actual native connection. Org admin MCP enablement, project permissions and query limits apply. | `claude mcp add-json mixpanel '{"type":"http","url":"https://<selected-region-host>/mcp","oauth":{"callbackPort":8787}}'` |
| netsuite | Use the authorized account-specific AI Connector Service URL, /all or the exact SuiteApp suffix. Verify native DCR client identity/redirect and only the mcp scope. Admin must enable SuiteScript/OAuth and the integration, install tools and assign a dedicated non-admin role with MCP/ACL permissions. Preserve ePHI exclusion; no endpoint or native registration is assumed. | `claude mcp add-json netsuite '{"type":"http","url":"<netsuite-mcp-url>","oauth":{"callbackPort":8787,"scopes":"mcp"}}'` |
| servicenow | Requires an active instance MCP server, its exact server name, and your own authorization-code OAuth client with a secret, JWT token format and mcp_server scope. Register the native redirect, verify sn_mcp_server.viewer plus tool ACLs, and preserve the documented 26 KB request/64 KB response limits. | `claude mcp add-json servicenow '{"type":"http","url":"https://<servicenow-host>/sncapps/mcp-server/mcp/<servicenow-mcp-server>","oauth":{"clientId":"<your-client-id>","callbackPort":8787,"scopes":"mcp_server"}}' --client-secret` |
| databricks-genie | Requires your bare workspace hostname and a registered Databricks client ID; dynamic registration is unsupported. Preserve ai-gateway/offline_access scopes and verify native redirect support. A secret is optional, not required. | `claude mcp add-json databricks-genie '{"type":"http","url":"https://<databricks-host>/ai-gateway/mcp-services/system.ai.genie_one_mcp","oauth":{"clientId":"<your-client-id>","callbackPort":8787,"scopes":"ai-gateway offline_access"}}'` |
| vanta | Select mcp.vanta.com (US), mcp.eu.vanta.com (Europe), or mcp.aus.vanta.com (Australia) before adding the server. No region is inferred. Verify provider-supported dynamic registration and native redirect/tool access; connectivity is unverified. | `claude mcp add --transport http vanta https://<vanta-mcp-host>/mcp --client-id <your-client-id> --callback-port 8787` |
| highlevel | Upstream uses a client-specific Cursor v2 endpoint. This recipe selects the separately documented universal endpoint, with fewer tools; verify provider-supported client registration, redirect support, and the required tools before adding it. | `claude mcp add --transport http highlevel https://services.leadconnectorhq.com/mcp/ --client-id <your-client-id> --callback-port 8787` |
| meta-ads | Upstream uses Cursor's registered Meta app ID and no dynamic client registration. Register a Meta OAuth client with your own allowed redirect URI; do not reuse Cursor's app ID. | `claude mcp add --transport http meta-ads https://mcp.facebook.com/ads --client-id <your-client-id> --callback-port 8787` |
| quickbooks-online | Intuit now publishes an MCP endpoint, but the upstream setup relies on Cursor-owned OAuth credentials. Verify provider-supported Claude Code client registration and redirect support first; connectivity is unverified. | `claude mcp add --transport http quickbooks-online https://mcp-e2e.quickbooks.intuit.com/mcp --client-id <your-client-id> --callback-port 8787` |
| docusign | Needs your own Docusign integration key and secret. | `claude mcp add --transport http docusign https://mcp.docusign.com/mcp --client-id <your-client-id> --callback-port 8787 --client-secret` |
| hubspot | Needs your own HubSpot app client ID and secret. | `claude mcp add --transport http hubspot https://mcp.hubspot.com --client-id <your-client-id> --callback-port 8787 --client-secret` |
| gmail | Google offers no dynamic client registration. Create a Desktop OAuth client in Google Cloud with the Gmail API enabled. | `claude mcp add --transport http gmail https://gmailmcp.googleapis.com/mcp/v1 --client-id <your-client-id> --callback-port 8787 --client-secret` |
| google-calendar | Google offers no dynamic client registration. Create a Desktop OAuth client in Google Cloud with the Calendar API enabled. | `claude mcp add --transport http google-calendar https://calendarmcp.googleapis.com/mcp/v1 --client-id <your-client-id> --callback-port 8787 --client-secret` |
| google-cloud-bigquery | Upstream now requires a team-owned Google client ID and secret. Verify a provider-supported native app type, redirect, and BigQuery scope; Cursor's web-app callback and backend secret storage do not transfer. Queries may be billed to the selected project, and execute_sql can write when IAM permits. | `claude mcp add --transport http google-cloud-bigquery https://bigquery.googleapis.com/mcp --client-id <your-client-id> --callback-port 8787 --client-secret` |
| salesforce | Update display/version to Salesforce (Custom) 1.0.2 while retaining the stable package key. Preserve External Client App rather than Connected App, native callback verification, PKCE without secret, JWT-based named-user tokens, exact mcp_api/refresh_token scopes and narrow server/org permissions. | `claude mcp add-json salesforce '{"type":"http","url":"<salesforce-mcp-url>","oauth":{"clientId":"<your-client-id>","callbackPort":8787,"scopes":"mcp_api refresh_token"}}'` |
| x | Requires a provider-supported native OAuth client and redirect; the example requests read scopes only. See [native X setup, posting and Chat](X.md) for explicit write opt-in and connection limits. | `claude mcp add-json x '{"type":"http","url":"https://api.x.com/mcp","oauth":{"clientId":"<your-client-id>","callbackPort":8787,"scopes":"tweet.read users.read"}}'` |
| x-ads | Replace media.write with media in source/provenance/native examples when needed. Keep manual native client/redirect qualification and independent authorization from X; do not try Cursor-owned client credentials as a fallback. ads.write/media consent still does not authorize a campaign, budget, upload or irreversible advertising action. Require a provider-supported native OAuth client/redirect; never reuse the Cursor client ID. Media scope is media, not media.write; exact ad/spend authority remains mandatory. | `claude mcp add-json x-ads '{"type":"http","url":"https://ads-api.x.com/mcp","oauth":{"clientId":"<your-client-id>","callbackPort":8787,"scopes":"ads.read ads.write media offline.access"}}'` |

## Not ported

| Plugin | Reason |
| --- | --- |
| expedia | Both ports blocked: manifest declares cursor:never and Grok Bot/sand availability only. https://www.expedia.com/playground/mcp uses server placement and User-Agent x-grokbot/1.0, which must not be transplanted or spoofed by native Codex/Claude. Source describes no-sign-in hotel searches but establishes no supported native client; do not expose the connection or invent booking/authentication. Destination/dates/guests/filters would be shared with Expedia if a supported connector is later qualified. |
| onenote | Cursor-hosted https://api.cursor.com/rest-mcp/onenote/mcp proxy with Cursor-mediated Microsoft Entra sign-in; source supplies no transferable native OAuth client or portable implementation. Exclude from both marketplaces. Do not reuse Cursor's proxy/identity, solicit credentials for an unavailable connector, or invent a Microsoft Graph MCP substitute. Preserve notebook/page read and write scope distinctions as source evidence only. |
| dynamics-365-sales | Source explicitly has no mcp.json, command or configurable endpoint: Cursor hosts/credentials it and other MCP clients cannot reach it. Do not invent a Dataverse MCP server, solicit organization/Entra credentials, or transplant Cursor OAuth identity. Source-only prerequisites remain commercial-cloud environment, work/school account, Sales license/security role/admin consent and user_impersonation; record them as evidence, not native setup. |
| oracle-fusion-cloud-erp | Source deliberately supplies no mcp.json, executable or portable endpoint: this is a Cursor-only hosted opt-in. Do not request Fusion usernames/passwords, turn an Oracle REST host into an invented MCP endpoint, or supply an unsupported local wrapper; retain the explicit blocked decision in both ports. |
| reddit | Cursor-hosted api.cursor.com/rest-mcp endpoint with Grok/Sand entitlement and cursor:never. No transferable native OAuth/client support is established; do not transplant the endpoint or promised write behavior. |
| google-search-console | The MCP server is Cursor's hosted proxy (`api.cursor.com/rest-mcp`), which needs a Cursor account. |
| uber-courier | Cursor REST proxy plus Grok registration; no portable native booking implementation is supplied. |
| sap-s4hana-cloud | Cursor hosts this connector and supplies no endpoint or implementation. Do not request communication-user credentials for an unavailable native connector. |
| strava | Only approved clients are accepted; Grok holds app credentials and performs token exchange. No supported native registration is supplied. |
| google-analytics | The MCP server is Cursor's hosted proxy (`api.cursor.com/rest-mcp`), which needs a Cursor account. |
| gong | Gong 1.1.0 requires HTTPS redirects; this port's localhost OAuth recipe cannot satisfy that requirement. Grok auto-registration does not establish Claude Code support. |
| runta | Runta requires Client ID Metadata Documents, not DCR. Native Claude Code client metadata and consent support have not been qualified; no automatic connection is exposed. |
| business-central | Cursor hosts and credentials this server; the source supplies no endpoint or portable implementation. |
| lark-base | The MCP server is Cursor's hosted proxy (`api.cursor.com/rest-mcp`), which needs a Cursor account. |
| onepay | The source limits this connector to Grok Bot/sand. A Claude directory listing does not establish supported Claude Code registration or tool access. |
| ralph-loop | Claude Code's official marketplace has a `ralph-loop` plugin for the same workflow. Install that one: `/plugin install ralph-loop@claude-plugins-official`. |
| finance | Grok Bot only (`minClientVersions.cursor` is `never`). |
| shopify-store | Grok Bot only (`minClientVersions.cursor` is `never`). |
| tailscale | Grok Bot only: one-click personal tailnets and bot-computer routing rely on the Grok runtime. |
| tesla | Grok Bot/sand only. Cursor supplies the REST proxy and vehicle key pairing; no portable Tesla endpoint is supplied. |
| gopuff | Grok Bot only, with a fixed mcp-grok-bot OAuth client; no supported Claude Code registration is supplied. |
| x-money | Grok Bot only (`minClientVersions.cursor` is `never`). |
| workday | No MCP config in the Cursor plugin; Cursor wires the server up on its side. |
| whatsapp-business | Metadata only; no MCP endpoint or implementation is supplied. |
| zoho-books | Metadata only; no MCP endpoint or implementation is supplied. |
| zoho-crm | Metadata only; no MCP endpoint or implementation is supplied. |
| zoho-desk | Metadata only; no MCP endpoint or implementation is supplied. |
| zoom | Zoom accepts only a `127.0.0.1` loopback redirect and rejects `localhost`, and Claude Code always signs in through `http://localhost:<port>/callback`. |
| google-docs | The MCP server is Cursor's hosted proxy (`api.cursor.com/rest-mcp`), which needs a Cursor account. |
| google-ads | The MCP server is Cursor's hosted proxy (`api.cursor.com/rest-mcp`), which needs a Cursor account. |
| power-bi | Grok Bot only and backed by Cursor's hosted REST MCP proxy; no native provider endpoint is supplied. |
| google-drive | The MCP server is Cursor's hosted proxy (`api.cursor.com/rest-mcp`), which needs a Cursor account. |
| google-sheets | The MCP server is Cursor's hosted proxy (`api.cursor.com/rest-mcp`), which needs a Cursor account. |
| google-slides | The MCP server is Cursor's hosted proxy (`api.cursor.com/rest-mcp`), which needs a Cursor account. |
| onedrive | The MCP server is Cursor's hosted proxy (`api.cursor.com/rest-mcp`), which needs a Cursor account. |
| outlook | The MCP server is Cursor's hosted proxy (`api.cursor.com/rest-mcp`), which needs a Cursor account. |
| outlook-calendar | The MCP server is Cursor's hosted proxy (`api.cursor.com/rest-mcp`), which needs a Cursor account. |
| sharepoint | The MCP server is Cursor's hosted proxy (`api.cursor.com/rest-mcp`), which needs a Cursor account. |
| teams | The MCP server is Cursor's hosted proxy (`api.cursor.com/rest-mcp`), which needs a Cursor account. |

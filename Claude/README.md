# Claude Code port

Claude Code versions of the Cursor plugins in this repository, as one marketplace: **16** workflow plugins and **166** MCP integrations.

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
| [LMTY](third_party/lmty/) | Read tracked competitors, competitive intelligence reports, change logs, evidence, social mentions, and market feeds for your products, and browse LMTY's public Markets, event timelines, and company, product, and person profiles. | — |
| [Sabre Developer Hub](third_party/sabre-developer-hub/) | Search and read Sabre Developer Hub documentation, OpenAPI specs, and Sabre-published agent skills for travel APIs, SDKs, and product collections. | — |
| [FreshBooks](third_party/freshbooks/) | Manage invoices, clients, expenses, bills, time tracking, and accounting reports. | — |
| [Campfire](third_party/campfire/) | Pull financial statements, ledgers, AR/AP, revenue recognition, and close status, and ask Ember about your books. | — |
| [Easyship](third_party/easyship/) | Compare courier rates, create shipments, buy labels, book pickups, track parcels, and read shipping analytics across 550+ couriers. | — |
| [folk](third_party/folk/) | Search and update people, companies, deals, notes, tasks, and interactions, enrich contacts, and run email campaigns in folk. | — |
| [Ploid](third_party/ploid/) | Search people, run source-reviewed research on one person, and build verified lists of people and decision-makers from Ploid's people index. | — |
| [lemlist](third_party/lemlist/) | Create multichannel outreach campaigns, build and preview sequences, add and enrich leads, manage CRM contacts, work inbox replies, read campaign stats, and check deliverability and DNS health in lemlist. | — |
| [Publer](third_party/publer/) | Create, schedule, and publish social media posts, manage drafts, ideas, labels, and media, and review analytics and competitor performance in Publer. | — |
| [Scalable Capital](third_party/scalable-capital/) | View your Scalable Capital portfolios, holdings, cash, savings, and market data, manage watchlists, alerts, and groups, and preview or place trades and savings plans. | — |
| [Orion Sleep](third_party/orion-sleep/) | Control your Orion Sleep System temperature, schedule, and settings. Set yourself away, add a guest, and even read your sleep insights. | — |
| [eSky](third_party/esky/) | Get travel information from eSky, the online travel agency, such as the destination countries eSky covers. | — |
| [Newegg](third_party/newegg/) | Browse Newegg deals on computer hardware and electronics, with item names, images, and prices. | — |
| [Vonage](third_party/vonage/) | Search the Vonage developer docs and get API references, SDK details, code samples, tutorials, and troubleshooting help for Vonage APIs. | — |
| [Wego](third_party/wego/) | Search and compare live flights and hotels on Wego, find airports and cities, look up public holidays, and get checkout links to book. | — |
| [Binance](third_party/binance/) | Read live Binance market data, such as futures price tickers. | — |
| [Glassnode](third_party/glassnode/) | Look up the crypto assets Glassnode covers and its on-chain and market data for Bitcoin, Ethereum, and more. | — |
| [SeatGeek](third_party/seatgeek/) | Search SeatGeek for concerts, sports, and other live events, with dates, venues, and starting ticket prices. | — |
| [Luxury Escapes](third_party/luxury-escapes/) | Search Luxury Escapes hotel offers by name, with guest ratings and links to the offer on Luxury Escapes. | — |
| [Wolfram](third_party/wolfram/) | Get computed answers from Wolfram\|Alpha, run Wolfram Language code, and search Wolfram documentation. | — |
| [DEWA](third_party/dewa/) | Read the latest news from Dubai Electricity and Water Authority (DEWA). | — |
| [Morpho](third_party/morpho/) | Read live Morpho vault, market, position, and docs data, and prepare unsigned transactions for your own wallet to sign. Never signs or sends. | — |
| [Redocly](third_party/redocly/) | Write, lint, and document APIs with Redocly. Skills for Redocly CLI, lint rules, and Redocly docs projects, plus live search across the Redocly docs. | — |
| [Airtasker](third_party/airtasker/) | Browse the Airtasker marketplace, post tasks, and accept offers. | — |
| [Tactiq](third_party/tactiq/) | Search your Tactiq meetings and read their summaries, action items, and transcripts. | — |
| [Phrase](third_party/phrase/) | Work with the Phrase language platform for translation, terminology, and quality checks. | — |
| [Stack Overflow](third_party/stack-overflow/) | Search trusted answers and knowledge from your company's Stack Overflow Internal site. | — |
| [Alchemy](third_party/alchemy/) | Read token prices, NFTs, transfers, and other blockchain data across 100+ chains, and manage your Alchemy apps. | — |
| [Canny](third_party/canny/) | See what customers ask for in Canny, what each request is worth, and what to build next. | — |
| [AssemblyAI](third_party/assemblyai/) | Transcribe audio and video, identify speakers, and summarize, translate, or redact transcripts with AssemblyAI. | — |
| [Quantum Metric](third_party/quantum-metric/) | Analyze funnels, errors, friction, and session replays in Quantum Metric to fix digital experience issues. | — |
| [Taskade](third_party/taskade/) | Work with your Taskade projects, tasks, AI agents, automations, and Taskade Genesis apps. | — |
| [Axiom](third_party/axiom/) | Search logs, query metrics, follow traces, and build dashboards and alerts in Axiom. | — |
| [Plivo](third_party/plivo/) | Send SMS and WhatsApp messages, make calls, and manage phone numbers on your Plivo account. | — |
| [Pinata](third_party/pinata/) | Upload, share, and manage files on Pinata. | — |
| [Artificial Analysis](third_party/artificial-analysis/) | Compare AI models and API providers on intelligence, price, speed, and latency with Artificial Analysis benchmarks. | — |
| [Magic Hour](third_party/magic-hour/) | Create and edit images and video with Magic Hour, such as text-to-image, image-to-video, face swap, and lip sync. | — |
| [PixVerse](third_party/pixverse/) | Create and edit videos and images with PixVerse through conversation. | — |
| [IPinfo](third_party/ipinfo/) | Look up IP address geolocation, network ownership, and VPN, proxy, and Tor detection with IPinfo. | — |
| [Deliverect](third_party/deliverect/) | Ask about your restaurant's sales, orders, menus, and opening hours across locations and channels in Deliverect. | — |
| [Paperform](third_party/paperform/) | Create Paperform forms that take payments, bookings, and signatures, and analyze the results. | — |
| [Raindrop.io](third_party/raindrop/) | Search, save, and organize your bookmarks in Raindrop.io. | — |
| [RocketReach](third_party/rocketreach/) | Find people and companies, get verified emails and phone numbers, and enrich accounts with RocketReach. | — |
| [Pollo AI](third_party/pollo/) | Generate and edit images and video with leading models through one Pollo AI sign-in, with credit estimates. | — |
| [Tolstoy](third_party/tolstoy/) | Create images and videos from your store's products, manage your media library, and read store analytics with Tolstoy. | — |
| [Fish Audio](third_party/fish-audio/) | Generate lifelike speech, clone voices, and transcribe audio with Fish Audio. | — |
| [Gleap](third_party/gleap/) | Triage Gleap support tickets, reply to customers, manage contacts and CRM pipelines, and write help center articles. | — |
| [Shipbook](third_party/shipbook/) | Investigate app issues with Shipbook's classified errors and log search. | — |
| [Process Street](third_party/process-street/) | Work with Process Street workflows, workflow runs, tasks, users, and data sets. | — |
| [Oobit](third_party/oobit/) | Pay online with single-use Oobit virtual cards, confirming each purchase in chat. | — |
| [Tomba](third_party/tomba/) | Find, verify, and enrich B2B email contacts with Tomba. | — |
| [Fair Value Calculator](third_party/fair-value-calculator/) | Look up fair value, quality scores, and buy rules for 40,000+ stocks, screen them, and check your portfolio. | — |
| [Emailit](third_party/emailit/) | Send email, verify domains, and manage campaigns and webhooks in Emailit. | — |
| [Formaloo](third_party/formaloo/) | Build and manage Formaloo forms, submissions, apps, and integrations. | — |
| [Templated](third_party/templated/) | Render images, PDFs, and MP4 videos from your Templated templates. | — |
| [RedirHub](third_party/redirhub/) | Set up domain redirects, branded short links, and dynamic QR codes, and fix domain DNS with RedirHub. | — |
| [Convirza](third_party/convirza/) | Work with Convirza call tracking, conversation analytics, phone numbers, SMS outreach, and AI voice agent reviews. | — |
| [Leadspicker](third_party/leadspicker/) | Find B2B prospects in Leadspicker, build prospect lists, and draft outreach sequences without sending them. | — |
| [Jepto](third_party/jepto/) | Ask about live Google Ads, GA4, Search Console, Meta Ads, and Google Business Profile data for your Jepto clients. | — |
| [ShortsIntel](third_party/shortsintel/) | Research short-form video and ads on TikTok, Instagram Reels, YouTube Shorts, and Facebook with ShortsIntel. | — |
| [Italic](third_party/italic/) | Search, recap, and save your Italic voice notes, and review what your workflows drafted. | — |
| [Evaboot](third_party/evaboot/) | Build LinkedIn Sales Navigator searches, export leads, find and verify emails, and push results to your CRM with Evaboot. | — |
| [Windsor.ai](third_party/windsor-ai/) | Report on and manage Google, Meta, TikTok, LinkedIn, and Microsoft ads and Instagram through Windsor.ai. | — |
| [AdPlug](third_party/adplug/) | Check Google, LinkedIn, Microsoft, and Meta ad campaigns, flag what needs attention, and make changes you approve with AdPlug. | — |
| [The Drive AI](third_party/the-drive-ai/) | Find, read, and reorganize files across Google Drive, OneDrive, SharePoint, and Dropbox, with changes previewed and undoable. | — |
| [easyPDF](third_party/easypdf/) | Edit, compress, merge, split, translate, and convert PDF files with easyPDF. | — |
| [Keboola](third_party/keboola/) | Explore and query your Keboola projects, build SQL transformations and flows, and debug failed jobs. | — |
| [Phare](third_party/phare/) | Check and manage your Phare uptime monitors, incidents, maintenance windows, and status pages. | — |
| [Grain](third_party/grain/) | Search your Grain meeting recordings and transcripts for cited answers, follow-ups, and meeting prep. | — |
| [FacturaDirecta](third_party/facturadirecta/) | Manage invoicing and accounting for freelancers and small businesses in Spain in your FacturaDirecta account. | — |
| [Ambrook](third_party/ambrook/) | Read your Ambrook transactions, invoices, bills, and financial reports. | — |
| [InsertChat](third_party/insertchat/) | Review the calls and chats your InsertChat AI receptionist and chatbot handled, look up leads, and train your assistant. | — |
| [Zarla](third_party/zarla/) | Build, edit, and publish websites hosted by Zarla. | — |
| [Dadan](third_party/dadan/) | Record, edit, transcribe, translate, and share videos with Dadan. | — |
| [ContextQA](third_party/contextqa/) | Author, run, and debug ContextQA test cases. | — |
| [Subbly](third_party/subbly/) | Manage products, subscriptions, customers, orders, and coupons in your Subbly store. | — |
| [MailSlurp](third_party/mailslurp/) | Send, receive, and test email and SMS with MailSlurp. | — |
| [Buzzfy](third_party/buzzfy/) | Audit your Instagram account, find what goes viral in your niche, answer comments and DMs, and schedule posts with Buzzfy. | — |
| [Signal House](third_party/signal-house/) | Send and track business SMS and MMS, manage phone numbers, and register 10DLC brands and campaigns in Signal House. | — |
| [LinqSender](third_party/linqsender/) | Check your LinqSender LinkedIn campaigns, read results and replies, and prepare new campaigns. | — |
| [Submagic](third_party/submagic/) | Edit videos with Submagic's AI editor, add captions, cut short clips, and publish to your socials. | — |
| [Creative Claw](third_party/creative-claw/) | Generate and edit on-brand images, videos, speech, and branded graphics with Creative Claw. | — |
| [PaidSync.ai](third_party/paidsync/) | Manage your Google, Meta, LinkedIn, and TikTok ads with the PaidSync.ai agent. | — |
| [DealMachine](third_party/dealmachine/) | Search properties, research owners, and build real estate lead lists with DealMachine. | — |

## Add these servers yourself

These servers require provider-specific endpoint, registration, redirect, or secret configuration before use. Read each row and verify those requirements first. Where the provider requires your own OAuth app, register `http://localhost:8787/callback` as its redirect URI. The commands below are templates for manually registered clients; when the selected endpoint supports dynamic client registration for Claude Code, omit the explicit client ID and any unnecessary secret. A plugin cannot hold a client secret. These recipes do not establish connectivity or authenticated tool coverage.

| Server | Why | Command |
| --- | --- | --- |
| apero | Both ports: qualification-only manual setup at https://api.aperoreserve.com/mcp. Source explicitly leaves transport, auth, DCR, redirects and tools unverified; invent neither client credentials nor a working recipe. Requires a restaurant account and monthly subscription per location; preserve sensitive guest names, telephone numbers, allergies and preferences. | `No command: qualify native client registration and redirect support first.` |
| artlist | Both ports: qualification-only manual setup at https://mcp.artlist.io/mcp. Source documents sign-in but does not establish DCR or native registration; do not invent credentials. AI generation spends Artlist credits: inspect balance/cost and obtain generation authority; preserve licensed-catalog distinctions. | `No command: qualify native client registration and redirect support first.` |
| bill | Both ports: qualification-only manual setup preserving https://gateway.preprod.bill.com/ai-mcp-server/v1. Source uses PKCE with Client ID Metadata Documents, not DCR, through auth.cashview.com/oauth with openid/offline_access; no API key, client ID or secret is supplied. Qualify native CIMD and environment explicitly; creating, approving or paying bills can move real money. | `No command: qualify native client registration and redirect support first.` |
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
| x-ads | X's MCP uses a fixed client ID whose allowed redirect URIs are not documented. Try X's client ID from the Cursor plugin's `mcp.json` first; if sign-in fails, register your own X app. | `claude mcp add-json x-ads '{"type":"http","url":"https://ads-api.x.com/mcp","oauth":{"clientId":"<your-client-id>","callbackPort":8787,"scopes":"ads.read ads.write media.write offline.access"}}'` |

## Not ported

| Plugin | Reason |
| --- | --- |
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

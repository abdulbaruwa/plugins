// Porting decisions for the Antigravity build. build.mjs reads this file.
//
// Each first-party workflow plugin listed in ../../.cursor-plugin/marketplace.json
// (non-third_party entries) is ported to a native Antigravity plugin under
// Antigravity/plugins/<name>/. Per-plugin settings live in PLUGINS.

export const PORT_INFO = {
  name: "cursor-plugins-antigravity",
  repository: "https://github.com/abdulbaruwa/plugins",
  description:
    "Antigravity port of the first-party workflow plugins from cursor/plugins: skills, subagents, rules, and lifecycle hooks adapted for Google Antigravity.",
};

// Skill frontmatter keys that only Cursor (or Claude Code) reads.
// Antigravity skills use `name` (matching folder name) and `description`.
export const STRIP_SKILL_KEYS = ["icon", "color", "mode", "reminder", "disable-model-invocation", "paths"];

// Antigravity native tool sets for subagents (`agents/<name>.md`).
export const AGENT_TOOLS = {
  full: ["read_file", "edit_file", "write_file", "run_command", "manage_task", "search_web"],
  readonlyShell: ["read_file", "run_command", "manage_task", "search_web"],
  readonlyPure: ["read_file", "search_web"],
};

// Explicit tool-set overrides for agents whose upstream frontmatter omits `readonly: true`
// or needs a narrower read-only tool grant in Antigravity.
export const AGENT_TOOL_OVERRIDES = {
  "advisor-subagent": AGENT_TOOLS.readonlyShell,
  "ci-watcher": AGENT_TOOLS.readonlyShell,
  "plugin-architect": AGENT_TOOLS.readonlyPure,
  "thermo-nuclear-code-quality-review": AGENT_TOOLS.readonlyShell,
  "thermo-nuclear-code-quality-review-subagent": AGENT_TOOLS.readonlyShell,
  "thermo-nuclear-review-subagent": AGENT_TOOLS.readonlyShell,
};

// Plugins in this port, populated by build.mjs before any rewrite runs.
export const ported = new Set();

function installCommand(name) {
  if (name === "<name>" || ported.has(name)) {
    return `cp -R Antigravity/plugins/${name} ~/.gemini/config/plugins/${name}`;
  }
  return `# Install ${name} from the Antigravity Marketplace or ~/.gemini/config/plugins/${name}`;
}

function installInline(name) {
  if (name === "<name>" || ported.has(name)) {
    return `install the \`${name}\` plugin from \`Antigravity/plugins/${name}/\` (copy to \`~/.gemini/config/plugins/${name}/\` or register \`Antigravity/plugins.json\`)`;
  }
  return `install the \`${name}\` plugin from the Antigravity Marketplace or \`~/.gemini/config/plugins/${name}/\``;
}

// Marks a `.cursor/` path that must survive the path rewrites (a read list that should
// still inspect a repo's existing Cursor files). build.mjs strips it after rewriting.
export const KEEP = "@@keep@@";

// Text rewrites for Markdown files, grouped so a plugin can opt out of a group.
// They run in order, after patches.
export const REWRITE_SETS = {
  env: [
    [/\bCURSOR_PLUGIN_ROOT\b/g, "PLUGIN_ROOT"],
    [/\bCURSOR_PROJECT_DIR\b/g, "WORKSPACE_ROOT"],
  ],
  tools: [
    [/\bAskQuestion\b/g, "ask_question"],
    [/You are a \*\*Task subagent\*\*/g, "You are a **subagent**"],
    [/\| Task subagent/g, "| Subagent"],
    [/\b([Aa]) Task (subagent|spawn)/g, "$1n `invoke_subagent` $2"],
    [/\b([Aa]) `Task`/g, "$1n `invoke_subagent`"],
    [/`Task`/g, "`invoke_subagent`"],
    [/\bTask tool\b/g, "`invoke_subagent` tool"],
    [/\bTask subagent/g, "subagent"],
    [/\bTask spawn/g, "`invoke_subagent` spawn"],
    [/\bomit Task `model`/g, "pass `Model: \"inherit\"` (or omit `Model`)"],
    [/\bInvoked via Task\b/g, "Invoked via `invoke_subagent`"],
    [/\bfull Task schema\b/g, "full `invoke_subagent` schema"],
    [/\bTask response\b/g, "subagent response"],
    [/subagent_type: (["']?)explore\1(?![\w-])/g, 'TypeName: $1research$1'],
    [/subagent_type: (["']?)shell\1(?![\w-])/g, 'TypeName: $1self$1'],
    [/subagent_type: (["']?)generalPurpose\1(?![\w-])/g, 'TypeName: $1self$1'],
    [/subagent_type: (["']?)([\w-]+)\1/g, "TypeName: $1$2$1"],
    [/\bgeneralPurpose\b/g, "self"],
  ],
  install: [
    [/run `\/add-plugin ([\w<>-]+(?:\.[\w-]+)*)`/g, (_, name) => installInline(name)],
    [/with `\/add-plugin ([\w<>-]+(?:\.[\w-]+)*)`/g, (_, name) => `by copying \`Antigravity/plugins/${name}/\` into \`~/.gemini/config/plugins/${name}/\``],
    [/\/add-plugin ([\w<>-]+(?:\.[\w-]+)*)/g, (_, name) => installCommand(name)],
  ],
  paths: [
    [
      /`AGENTS\.md`, `\.cursor\/rules\/`, `\.cursor\/skills\/`/g,
      `\`GEMINI.md\` or \`AGENTS.md\`, \`.agents/rules/\` or \`${KEEP}.cursor/rules/\`, \`.agents/skills/\` or \`${KEEP}.cursor/skills/\``,
    ],
    [
      /`AGENTS\.md`, `\.cursor\/rules\/`/g,
      `\`GEMINI.md\` or \`AGENTS.md\`, \`.agents/rules/\` or \`${KEEP}.cursor/rules/\``,
    ],
    [
      /~\/\.cursor\/projects\/<([^>]+)>\/agent-transcripts\/?/g,
      "<appDataDir>/brain/<conversation-id>/.system_generated/logs/",
    ],
    [/(?<!@@keep@@)~\/\.cursor\/skills\//g, "~/.gemini/config/skills/"],
    [/(?<!@@keep@@)~\/\.cursor\/plugins\//g, "~/.gemini/config/plugins/"],
    [/(?<!@@keep@@)~\/\.cursor\/rules\//g, "~/.gemini/config/rules/"],
    [/(?<!@@keep@@|~\/)\.cursor\/skills\//g, ".agents/skills/"],
    [/(?<!@@keep@@|~\/)\.cursor\/rules\//g, ".agents/rules/"],
    [/\.cursor\/advisor\b/g, ".agents/advisor"],
    [/\.cursor\/ralph\b/g, ".agents/ralph"],
    [/\.cursor\/hooks\/state\b/g, ".agents/hooks/state"],
  ],
};

export const DEFAULT_REWRITE_SETS = ["env", "tools", "install", "paths"];

// Antigravity `invoke_subagent` supports Model: inherit | pro | flash | flash_lite.
const PSTACK_MODELS = [
  [/\bclaude-opus-5-5-(?:max|xhigh|high|medium|low)(?:-fast)?(?![-\w])/g, "pro"],
];

const TRANSCRIPT_DIR =
  "`<appDataDir>/brain/<conversation-id>/.system_generated/logs/transcript.jsonl` (where `<appDataDir>` is `~/.gemini/antigravity` in Antigravity 2.0, `~/.gemini/antigravity-cli` in the CLI, or `~/.gemini/antigravity-ide` in the IDE; use `transcript_full.jsonl` only for lines marked with `truncated_fields`)";

// Cursor runtime details pstack names inline, mapped to Antigravity equivalents.
const PSTACK_RUNTIME = [
  [/pstack-models\.mdc/g, "pstack-models.md"],
  [/~\/\.cursor\/projects\/\*\//g, "<appDataDir>/brain/*/"],
  [
    /The system prompt names the workspace's `agent-transcripts\/` directory\./g,
    `The active conversation's transcript is at ${TRANSCRIPT_DIR}.`,
  ],
  [
    /the active workspace's `agent-transcripts\/` directory \(the system prompt names (?:this|the) path/g,
    `the active conversation's transcript directory, ${TRANSCRIPT_DIR} (the system prompt provides your Conversation ID`,
  ],
  [
    /Use `environment: "local"` only when the worker needs access to something on the user's computer\./g,
    'Use `Workspace: "inherit"` only when the worker must share the parent checkout.',
  ],
  [
    /When a worker must start from a non-default pushed branch, pass `cloud_base_branch`\./g,
    'A `Workspace: "share"` or `"branch"` copy starts from the current repository state, so a worker that must start from another pushed branch runs `git fetch origin <branch> && git checkout <branch>` first.',
  ],
  [/`environment: "cloud"`/g, '`Workspace: "share"`'],
  [
    /in the (?:current|root) agent's store \(path in the system prompt\)/g,
    "in your conversation artifact/scratch directory (`<appDataDir>/brain/<conversation-id>/scratch/`) or an agreed workspace-outside directory such as `~/.gemini/config/pstack/`",
  ],
  [
    /Each owner is a Cursor cloud agent/g,
    'Each owner is a local Antigravity subagent in an isolated workspace (`Workspace: "share"` or `"branch"`)',
  ],
  [
    /Assume the VM dies\./g,
    "Assume the session ends; subagents stop, while pushed branches, PRs, and saved artifacts survive.",
  ],
  [
    /4-6 options each, `allow_multiple: true`/g,
    'concise options each (the UI adds "Other" automatically), `is_multi_select: true`',
  ],
  [/Cursor's `\/loop`/g, "Antigravity's `schedule` tool (`/schedule`)"],
  [/`\/loop` is Cursor's built-in wake mechanism/g, "`schedule` (`/schedule`) is Antigravity's built-in timer and cron wake mechanism"],
  [/\brestart Cursor\b/g, "start a new Antigravity session"],
  [/\.cursor\/worktrees\/myrepo\/x/g, ".agents/worktrees/x"],
  [/Cursor's built-in babysit skill/g, "any other installed babysit skill"],
  [/ or from Customize in the sidebar/g, " or from the Plugins Manager"],
  [/, and mention once that a Custom Mode keeps it on\./g, "."],
  [
    /It was started with Enter\. Start it as a Custom Mode, or start each task with `\/poteto-mode`\./g,
    "Skills are loaded progressively per task. Ask to run `poteto-mode` at the start of each task.",
  ],
  [/, or run them as cloud agents, which each get their own machine/g, ' (`Workspace: "share"` or `"branch"`)'],
  [/, as cloud agents \|/g, " |"],
  [/Run them as cloud agents, or say/g, "Say"],
  [
    /, and a Custom Mode keeps `\/poteto-mode` in context on every turn\. \[Set up pstack\]\(\.\/01-setup\.md#run-your-first-task\) shows how to start one\./g,
    ". Ask to activate `poteto-mode` at the start of each new task.",
  ],
  [
    /The cleanest isolation is a \[cloud subagent\]\([^)]*\)\.[^\n]*/g,
    'Give each subagent its own workspace (`Workspace: "share"` for a shared-repo worktree or `"branch"` for an isolated clone) so concurrent workers never collide. They still share this machine\'s ports and build caches, so stagger anything that boots the app.',
  ],
  [/an isolated worktree or cloud agent/g, 'an isolated workspace (`Workspace: "share"` or `"branch"`)'],
  [
    /A \[Cursor Project\]\(https:\/\/cursor\.com\/blog\/projects\)[^\n]*/g,
    "In Antigravity the coordinator is your conversation (or a `run_workflow` script / `/swarm` when explicitly invoked). Use `schedule` for timed wakeups and `invoke_subagent` with `Workspace: \"share\"` to direct parallel workers on this machine.",
  ],
  [
    /pstack ships this as a dormant \[automation pack\][^\n]*/g,
    "The Cursor version of pstack ships an automation pack for this. In Antigravity, use the built-in `automation` skill (`/automation`) or `schedule` tool instead.",
  ],
  [/, and Projects and automations that scale past one agent\./g, "."],
  [/## Build a bot UI with `\/make-bot-ui`\n\n[^\n]*\n\n/g, ""],
  [
    /a chart or diagram from `\/visualize`/g,
    "an interactive visual widget using Antigravity's built-in `generative_ui` skill (or a Mermaid diagram in an artifact)",
  ],
  [/and a `\/visualize` chart for numbers/g, "and an interactive chart via `generative_ui` for numbers"],
  [/, and resume one only in the strict cases/g, ", and continue one with `send_message` only in the strict cases"],
];

const SKILL_CREATOR = [
  [/Cursor's built-in `create-skill` flow/g, "Antigravity's built-in `agy-customizations` skill guide"],
  [/Cursor's built-in `create-skill` skill/g, "Antigravity's built-in `agy-customizations` skill"],
  [/Cursor's built-in `create-skill`/g, "Antigravity's built-in `agy-customizations` skill"],
  [
    /\*\*create-skill\*\* skill \(Cursor's built-in for authoring SKILL\.md files\)/g,
    "**agy-customizations** skill (Antigravity's built-in guide for authoring `SKILL.md` files and plugins)",
  ],
  [/`create-skill`/g, "`agy-customizations`"],
  [/\bvia create-skill\b/g, "via `agy-customizations`"],
];

const HTML_PAGE_SETUP =
  "Write one self-contained HTML file: inline CSS and JS, no build step, no network requests except an optional pinned CDN script. Support light and dark (`prefers-color-scheme`). Save it to `${TMPDIR:-/tmp}/<name>.html` (or your conversation artifact directory) unless the user names a path, then open it (`open` on macOS, `xdg-open` on Linux) or render an interactive inline widget using Antigravity's built-in `generative_ui` skill when appropriate.";
const CANVAS_SETUP =
  "Read `~/.cursor/skills-cursor/canvas/SKILL.md` first. It contains the generation policy, design guidance, slop rules, self-check, and file-path conventions you must follow. The full component and hook surface is declared in `~/.cursor/skills-cursor/canvas/sdk/index.d.ts` and its sibling `.d.ts` files — read them to discover exact exports and prop shapes rather than guessing.";
const CANVAS_WORDS = [
  [/Cursor Canvas/g, "HTML page"],
  [/(?<![-\w/<])canvas(?![-\w>.])/g, "page"],
  [/(?<![-\w/<])Canvas(?![-\w>.])/g, "Page"],
];

export const PLUGINS = {
  advisor: {
    notes: [
      "Hooks rewritten in Node.js for Antigravity's root `hooks.json` contract (`PostToolUse` on `edit_file|write_file` and `invoke_subagent`, plus `Stop` returning `{\"decision\": \"continue\"}`). No `jq` dependency.",
      "Consults `advisor-subagent` via `invoke_subagent` (default `Model: \"pro\"`, read-only tools) and continues existing sessions with `send_message`. State lives in `.agents/advisor/`.",
    ],
  },
  "agent-compatibility": {
    notes: [
      "Review agents use Antigravity native frontmatter (`subagent: true`, `mainAgent: false`, read-only shell tool grant: `read_file`, `run_command`, `manage_task`, `search_web`).",
      "The published scanner checks Cursor files (`.cursor/rules`, `.cursor/mcp.json`); `compatibility-scan-review` treats `GEMINI.md`, `AGENTS.md`, `.agents/rules/`, `.agents/skills/`, `.agents/plugins/`, and `mcp_config.json` as Antigravity equivalents.",
    ],
    patches: [
      {
        file: "README.md",
        find: "If you want to use this plugin directly, symlink this directory into:\n\n```bash\n~/.cursor/plugins/local/agent-compatibility\n```",
        replace:
          "To use this plugin in Antigravity, copy or symlink this directory into:\n\n```bash\n~/.gemini/config/plugins/agent-compatibility\n```",
      },
      {
        file: "agents/compatibility-scan-review.md",
        find: "- Keep accelerator context separate from the deterministic compatibility score itself.",
        replace:
          "- Keep accelerator context separate from the deterministic compatibility score itself.\n- The scanner's accelerator checks look for Cursor files (`AGENTS.md`, `.cursor/rules`, `.cursor/skills`, `.cursor/mcp.json`). Treat `GEMINI.md`, `AGENTS.md`, `.agents/rules/`, `.agents/skills/`, `.agents/plugins/`, and `mcp_config.json` as Antigravity equivalents, and do not recommend adding Cursor-only files unless the repo already uses Cursor.",
      },
    ],
  },
  "cli-for-agent": {
    notes: ["Ported as-is into a native Antigravity plugin (`plugin.json` + `skills/cli-for-agents/SKILL.md`)."],
  },
  "continual-learning": {
    notes: [
      "Root `hooks.json` runs a Node.js `Stop` hook (`./hooks/continual-learning-stop.mjs`) using Antigravity's camelCase stdin payload (`transcriptPath`, `continuationActive`, `terminationReason`) and `PLUGIN_DATA` cadence state.",
      "Mines Antigravity transcripts (`<appDataDir>/brain/<conversation-id>/.system_generated/logs/transcript.jsonl`) and updates `AGENTS.md` (or `GEMINI.md` when the repo uses `GEMINI.md` without `AGENTS.md`).",
    ],
  },
  "create-plugin": {
    notes: [
      "Rewritten to scaffold and validate native Antigravity plugins (root `plugin.json`, `skills/*/SKILL.md`, `agents/*.md`, `rules/AGENTS.md`, root `hooks.json`, `mcp_config.json`, and `plugins.json`).",
    ],
  },
  "cursor-sdk": {
    rewriteSets: [],
    notes: ["Unchanged skill body: teaches the `@cursor/sdk` TypeScript SDK (requires a Cursor API key). Packaged as a native Antigravity plugin."],
  },
  "cursor-team-kit": {
    notes: [
      "Always-apply rules (`no-inline-imports`, `typescript-exhaustive-switch`) are consolidated directly into Antigravity's native `rules/AGENTS.md` (loaded automatically whenever the plugin is enabled).",
      "`pr-review-canvas` uses an isolated run directory, accurate visible diffs, and a self-contained HTML artifact preview instead of Cursor's in-app Canvas.",
      "`workflow-from-chats` reads Antigravity transcripts under `<appDataDir>/brain/<conversation-id>/.system_generated/logs/transcript.jsonl`, and `loop-on-ci` uses `run_command` backgrounding with `NotificationTimeoutSeconds`.",
    ],
    patches: [
      {
        file: "skills/workflow-from-chats/SKILL.md",
        find: "recent Cursor chats",
        replace: "recent Antigravity conversations",
      },
      {
        file: "skills/workflow-from-chats/SKILL.md",
        find: "## Scope\n",
        replace:
          "## Scope\n\n- Antigravity transcripts live at `<appDataDir>/brain/<conversation-id>/.system_generated/logs/transcript.jsonl` (and `transcript_full.jsonl` when a line has `truncated_fields`), where `<appDataDir>` is `~/.gemini/antigravity` (Antigravity 2.0), `~/.gemini/antigravity-cli` (CLI), or `~/.gemini/antigravity-ide` (IDE). Inspect `transcript.jsonl` first and link conversations as `[<label>](conversation://<conversation-id>)`.\n",
      },
      {
        file: "skills/loop-on-ci/SKILL.md",
        find: "4. If checks are pending, watch with `gh pr checks --watch --fail-fast`.",
        replace:
          "4. If checks are pending, watch with `gh pr checks --watch --fail-fast` using `run_command` with a short `WaitMsBeforeAsync` (e.g. `1000`) and `NotificationTimeoutSeconds` so it runs asynchronously and wakes you automatically when done.",
      },
      {
        file: "agents/ci-watcher.md",
        find: "4. If checks are pending, watch: `gh pr checks --watch --fail-fast`",
        replace:
          "4. If checks are pending, watch: `gh pr checks --watch --fail-fast` (backgrounded via `run_command` with `NotificationTimeoutSeconds` so you are notified automatically without polling)",
      },
    ],
  },
  "docs-canvas": {
    notes: ["Renders a self-contained HTML page (or inline widget via `generative_ui`) instead of a Cursor Canvas. The skill is still a placeholder upstream."],
    rewrites: CANVAS_WORDS,
    patches: [
      { file: "skills/docs-canvas/SKILL.md", find: CANVAS_SETUP, replace: HTML_PAGE_SETUP.replace("<name>", "docs-<slug>") },
      {
        file: "skills/docs-canvas/SKILL.md",
        find: "> **Status:** placeholder. The skill structure is in place so the canvas\n> welcome page can surface this plugin via the marketplace query, but the\n",
        replace: "> **Status:** placeholder. The skill structure is in place, but the\n",
      },
      {
        file: "skills/docs-canvas/SKILL.md",
        find: "## Render with canvas primitives\n\nPrefer built-in canvas components over raw HTML:",
        replace: "## Render with plain HTML\n\nUse semantic HTML, CSS, and inline SVG:",
      },
      {
        file: "skills/docs-canvas/SKILL.md",
        find: "Use diagrams (DAG layout, mermaid) for architecture.",
        replace: "Use inline SVG or Mermaid diagrams for architecture.",
      },
      {
        file: "README.md",
        find: "The skill structure is complete and the Canvas welcome page will surface it in the marketplace, but",
        replace: "The skill structure is complete, but",
      },
      { file: "README.md", find: "- Cursor with Canvas enabled.", replace: "- A browser (or Antigravity's built-in `generative_ui` skill) to view the generated HTML page." },
    ],
  },
  "dyl-stack": {
    notes: [
      "Subagent calls use Antigravity's `invoke_subagent` (`TypeName: \"dyl-agent\"`, `thermo-nuclear-review-subagent`, etc.) and `send_message` for continuations.",
      "Repo guidance reads `GEMINI.md`/`AGENTS.md` and `.agents/rules/`/`.cursor/rules/`. Deep reviews use a read-only `self` bug-hunting subagent in place of Cursor's Bugbot.",
      "Builds on `pstack`, `thermos`, and `cursor-team-kit`. `build-figma` pairs with Antigravity's Figma Marketplace plugin (`antigravity-plugins-partners/plugin/figma`).",
    ],
    rewrites: [
      [/\(`invoke_subagent` `model: inherit`, or omit `model`\)/g, '(pass `Model: "inherit"` on `invoke_subagent`)'],
      [/; resume the existing one\./g, "; continue the existing one with `send_message`."],
      [/Resume an existing `dyl-agent` for the conversation/g, "Continue an existing `dyl-agent` for the conversation with `send_message`"],
      [/or resume the existing one\)/g, "or continue the existing one with `send_message`)"],
      [
        /Do not inline this skill into `self`\./g,
        "Do not inline this skill into `self`. Pass the absolute paths of this skill's `SKILL.md` and pstack's `poteto-mode` `SKILL.md` in the `Prompt`.",
      ],
    ],
    patches: [
      {
        file: "skills/dyl-review/SKILL.md",
        find: "plus exactly one `bugbot` subagent with `Diff: branch changes` (Cursor's built-in `/review-bugbot`)",
        replace:
          "plus exactly one Bugbot stand-in (Antigravity has no Cursor Bugbot): a `self` subagent given the branch diff (`git diff <base>...HEAD`) and an explicit read-only prompt to find bugs, regressions, and security issues with `file:line` evidence and no style notes",
      },
      {
        file: "skills/dyl-review/SKILL.md",
        find: "- **Dyl-mode.** Read the `dyl-mode` skill's Dylan gates and pstack `poteto-mode`'s Principles index.",
        replace:
          "- **Dyl-mode.** Read the `dyl-mode` skill's Dylan gates and pstack `poteto-mode`'s Principles index, using their installed `SKILL.md` paths passed by the parent.",
      },
      {
        file: "skills/dyl-mode/references/requirements.md",
        find: "They sit beside `setup-pstack`: `<setup-pstack dir>/../poteto-mode/SKILL.md`, `../poteto-mode/playbooks/<name>.md`, `../principle-<name>/SKILL.md`, `../bro/SKILL.md`, `../unslop/SKILL.md`.",
        replace:
          "They sit beside `setup-pstack` inside the installed `pstack` plugin: `<pstack root>/skills/poteto-mode/SKILL.md`, `<pstack root>/skills/poteto-mode/playbooks/<name>.md`, `<pstack root>/skills/principle-<name>/SKILL.md`, `<pstack root>/skills/bro/SKILL.md`, `<pstack root>/skills/unslop/SKILL.md`.",
      },
      {
        file: "skills/dyl-mode/references/requirements.md",
        find: "| `control-ui`, `verify-this`, and `deslop` are in your skill list | Their listed paths. |",
        replace: "| `control-ui`, `verify-this`, and `deslop` are in your skill list | Read their listed `SKILL.md` paths with `read_file`. |",
      },
      {
        file: "skills/dyl-mode/references/requirements.md",
        find: "| `figma` | `figma-design-to-code` is in your skill list and a Figma MCP tool call succeeds | Its listed path. |",
        replace:
          "| `figma` (`antigravity-plugins-partners/plugin/figma` from the Antigravity Marketplace) | a Figma design-to-code skill is in your skill list and a Figma MCP tool call succeeds | Read its listed `SKILL.md` path with `read_file`. |",
      },
    ],
  },
  "grok-voice": {
    rewriteSets: [],
    notes: ["Unchanged skill bodies: adds xAI Grok voice APIs to your app (Grok is the product being integrated). Packaged as a native Antigravity plugin."],
  },
  orchestrate: {
    rewriteSets: ["env"],
    notes: [
      "Unchanged `@cursor/sdk` cloud-dispatcher workflow: from Antigravity you act as the local dispatcher kicking off Cursor cloud planners through `@cursor/sdk`.",
      "Requires a Cursor account billed for cloud agents, `CURSOR_API_KEY`, `bun` on `PATH`, and `bun install` in `skills/orchestrate/scripts/`. Also install `cursor-sdk`.",
    ],
    patches: [
      {
        file: "skills/orchestrate/SKILL.md",
        find: "**Dispatcher.** You're in a local IDE session and the user typed `/orchestrate <goal>`.",
        replace:
          "**Dispatcher.** You're in a local Antigravity session (or Cursor IDE chat) and the user asked to orchestrate a goal with the `orchestrate` skill.",
      },
    ],
  },
  "origin-apps": {
    rewriteSets: [],
    notes: ["Unchanged skill bodies: teaches the Cursor Origin API. Packaged as a native Antigravity plugin."],
  },
  "pr-review-canvas": {
    notes: [
      "Renders a self-contained HTML review page in an isolated run directory with accurate visible diffs and a task-owned loopback preview server.",
    ],
  },
  pstack: {
    notes: [
      "Model roles map to Antigravity's `invoke_subagent` `Model` tiers (`inherit`, `pro`, `flash`, `flash_lite`). `setup-pstack` writes `~/.gemini/config/rules/pstack-models.md`.",
      "Cursor cloud subagents map to Antigravity local subagents with `Workspace: \"share\"` or `\"branch\"`, `resume` maps to `send_message`, `AskQuestion` maps to `ask_question`, and `/loop` maps to `schedule` (`/schedule`).",
      "Leaves out the Cursor Automations pack (`automations/benny`) and `make-bot-ui` (Grok Bot webhooks); includes a native Antigravity adapter at `docs/harness/antigravity.md`.",
    ],
    exclude: ["automations", "skills/make-bot-ui", "docs/harness/claude-code.md"],
    rewrites: [
      ...PSTACK_MODELS,
      ...PSTACK_RUNTIME,
      [/configured (bug-fix|feature|perf-issue|hillclimb|refactoring) model \(default `pro`\)/g, "configured $1 model (default `inherit`)"],
      [/in agent mode because readonly strips MCP access/g, "with required tools retained and an explicit read-only research brief"],
      ...SKILL_CREATOR,
    ],
    prepend: [
      {
        file: "skills/how/SKILL.md",
        text: "Use one native `research` (or read-only `self`) explanation subagent only when delegation is authorized; otherwise explain directly. Inherit the session model (`Model: \"inherit\"`) and keep the answer grounded in the scoped code.",
      },
      {
        file: "skills/why/SKILL.md",
        text: "Read only the authorized project and record. Connected research does not authorize sending messages or changing code. State missing sources and distinguish authors' statements from inference.",
      },
      {
        file: "skills/statechart/SKILL.md",
        text: "Use an owned scratch directory outside the repo (such as your conversation `scratch/` directory), and preserve evidence before cleanup. Read ../../docs/harness/antigravity.md for native tool and skill routing. The TypeScript launcher needs a supported Node, Bun, or Deno runtime. It uses existing TLA2TOOLS/JAVA when supplied, otherwise mise may download TLC/Java. Optional SVG rendering uses Pele 1.9.0 in an owned cache outside the repo; inspect dependencies and disclose downloads before running. A model or bounded result is not proof of the whole system.",
      },
      {
        file: "skills/ketchup-video/SKILL.md",
        text: "Read the packaged `ketchup` skill by its installed `SKILL.md` path when routing. Use only rendering and artifact tools actually available in the session. Never claim a video or inspection without file evidence; use the stated failure path if rendering or attachment is unavailable.",
      },
      {
        file: "skills/poteto-mode/SKILL.md",
        text: "Read ../../docs/harness/antigravity.md for this port's native Antigravity tools (`invoke_subagent`, `send_message`, `ask_question`, `schedule`), model tiers, conversation transcript paths, and prerequisite gates before following the runtime instructions below.",
      },
      {
        file: "skills/create-formal-verification-skill/SKILL.md",
        text: "Run real-code negative controls in an isolated workspace (`Workspace: \"share\"` or git worktree). Preserve unrelated changes, restore only your control edits, and retain evidence outside the disposable checkout. A generated-input fallback is testing, not a formal proof.",
      },
      {
        file: "skills/maintain-formal-verification-skill/SKILL.md",
        text: "Run real-code negative controls in an isolated workspace (`Workspace: \"share\"` or git worktree). Preserve unrelated changes, restore only your control edits, and retain evidence outside the disposable checkout. A generated-input fallback is testing, not a formal proof.",
      },
      {
        file: "skills/sharpen/SKILL.md",
        text: "Keep the user's explicit scope, constraints, and approval gates. Propose changing a user-owned constraint instead of silently relaxing it.",
      },
    ],
    patches: [
      {
        file: "README.md",
        find: "that's it. the other skills are situational, and the mode skill uses them for you as needed. out of the box, code delegates (feature, refactoring, bug fix, perf, hillclimb), prose, and judgment go to opus 5.5 at xhigh, and no role runs above xhigh. outside a review panel, fable 5.2 runs only when you name it or after two opus 5.5 runs of the same brief fail. the default panel is fable 5.2 / opus 5.5 / gemini 4 neon. [`/setup-pstack`](./skills/setup-pstack/SKILL.md) changes any of it.",
        replace:
          "The other skills are situational. This native Antigravity port defaults code and swarm/tooling roles to `inherit`, judgment/prose and hardest work to `pro`, and two-seat panels to `pro` plus `inherit`. Existing configured roles override those defaults. Use the `setup-pstack` skill to customize `~/.gemini/config/rules/pstack-models.md`.",
      },
      {
        file: "skills/poteto-mode/SKILL.md",
        find: "**Defaults for every `Task` call.** `run_in_background: true`, agent mode (readonly strips MCP), file pointers not inlined context, and an explicit model per role, Project workers included. `/setup-pstack` writes `~/.cursor/rules/pstack-models.mdc`, whose per-role lines override the defaults below and the role models in the routed skills (`arena`, `swarm`, `interrogate`). A role with no line keeps its default. A line of `inherit-parent` or `auto` runs the role on the parent model, so omit `model` and spawn `generalPurpose`, because `poteto-agent` defaults to Opus 5.5. Each code playbook reads its own line (`feature, refactoring`, `bug-fix`, `perf-issue`, or `hillclimb`), prose and judgment read `judgment and prose`, and trivial mechanical edits read `swarm workers`. If the rule has no `# defaults: 3` line, an older setup wrote it. Keep honoring its lines, and tell the user once per session to rerun `/setup-pstack`.\n\n- Code, prose, and judgment: `claude-opus-5-5-xhigh-fast`.\n- Trivial mechanical edits: `claude-opus-5-5-high-fast`.\n- Diverse review and design panels: one runner each on `claude-fable-5-2-high`, `claude-opus-5-5-high-fast`, and `gemini-4-neon-xhigh`.\n\n**Fable 5.2 is an exception.** It runs outside a panel only when the user named it for this task or two Opus 5.5 xhigh runs of the same brief failed its check. Say which. Difficulty alone never qualifies.\n\n**Match the model to the job.** Start from the role's line or default, keep its family, and set the level the job needs. The `/setup-pstack` budget sets each role's starting level. Panel seats keep their listed level. Raise any other role one step, up to xhigh, for the hardest or subtlest work, lower it one step for judgment, and two or more steps for routine work. No role runs above xhigh. Opus 5.5 always runs its `-fast` slug. Verification always runs on the `swarm workers` model, `claude-opus-5-5-high-fast` by default. A Gemini seat runs at `gemini-4-neon-xhigh` unless its line names another level. If the Task tool rejects a slug, never pass it again. Fall back to the role's line or default, then the calling skill's fallback, then the closest valid slug of the same family, then omit `model`. Say so.",
        replace:
          "**Native Antigravity role defaults.** Every `invoke_subagent` call runs asynchronously in the background and notifies you automatically when done (no polling). Pass file pointers instead of inlined blobs, and use `Workspace: \"share\"` (or `\"branch\"`) when a worker writes files concurrently. Honor existing role tiers from `~/.gemini/config/rules/pstack-models.md`. Without a role preference: code and swarm/tooling work use `inherit` (or `flash` under lower budgets); judgment, prose, and hardest work use `pro`; candidate panels use `pro` and `inherit` (one seat each). Use `research` for pure read-only codebase/web exploration, or `poteto-agent` / `self` with an explicit read-only brief when shell verification is needed. The Cursor Fable/Opus/Gemini matrix and `defaults: 3` migration do not apply to this port.\n\n**Match the tier to the job.** `invoke_subagent` accepts only `Model`: `inherit`, `pro`, `flash`, or `flash_lite`. Never invent vendor slugs or effort suffixes. If a tier is unavailable, fall back to `inherit` and disclose it.",
      },
      {
        file: "skills/swarm/SKILL.md",
        find: "3. Pick the worker model from the `swarm workers` line in `~/.cursor/rules/pstack-models.mdc`. If the rule or that line is missing, use `claude-opus-5-5-high-fast`. For `auto` or `inherit-parent`, omit `model` so the workers run on the parent model. If the Task tool rejects a slug, use the default and say so. If it rejects the default, use the closest valid slug of the same family from its error message. For a model race, name each arm's model up front. Pick each subagent's reasoning level for the job, per the Subagents section of the **poteto-mode** skill.",
        replace:
          "3. Pick the worker `Model` tier from the `swarm workers` line in `~/.gemini/config/rules/pstack-models.md` (default `inherit`). Accepted `invoke_subagent` values are `inherit`, `pro`, `flash`, and `flash_lite`. For large fan-outs where orchestration is programmatic, consider Antigravity's `run_workflow` tool (read the built-in `run-workflow` skill first); do not call the native `swarm` tool unless the user explicitly invoked `/swarm`.",
      },
      {
        file: "skills/how/SKILL.md",
        find: "Spawn one Task subagent with `subagent_type: generalPurpose` and `readonly: true` that explores and explains in one pass. Give it the user's question and this brief:",
        replace:
          'When authorized and available, spawn one native `research` (or read-only `self`) subagent via `invoke_subagent` with `Model: "inherit"` that explores and explains in one pass. Give it the user\'s question and the following brief; otherwise perform that read-only explanation directly:',
      },
      {
        file: "README.md",
        find: "claude code leaves auto-update off for third-party marketplaces, so pstack stays on the version you installed. to turn it on, run `/plugin`, open the **marketplaces** tab, select `cursor-plugins`, and choose **enable auto-update**. to update once by hand, run `claude plugin update pstack@cursor-plugins`.",
        replace:
          "this community Antigravity port lives under `Antigravity/plugins/pstack/`. To update after pulling upstream changes, rebuild with `node Antigravity/scripts/build.mjs` and copy or point `~/.gemini/config/plugins.json` at `Antigravity/plugins.json`.",
      },
      {
        file: "README.md",
        find: "in claude code:\n\n```bash\n/plugin marketplace add cursor/plugins\n/plugin install pstack@cursor-plugins\n```",
        replace:
          "in Antigravity, register `Antigravity/plugins.json` in `~/.gemini/config/plugins.json` (or copy `Antigravity/plugins/pstack` to `~/.gemini/config/plugins/pstack`).",
      },
      {
        file: "README.md",
        find: "claude code installs a generated copy of pstack, including this readme and the guide, from [`harness/pstack/`](https://github.com/cursor/plugins/tree/main/harness/pstack) at the repository root. after you change pstack, run `node scripts/generate-pstack-harness-trees.mjs` from the repository root and commit the result. ci fails while the generated copy is out of date.",
        replace:
          "this community Antigravity port is generated under `Antigravity/plugins/pstack/`. Maintain it through `Antigravity/scripts/port.config.mjs` and `Antigravity/overrides/pstack/`, then run `node Antigravity/scripts/build.mjs` from the repository root and commit the generated output. `node Antigravity/scripts/build.mjs --check` verifies output freshness and override locks.",
      },
      {
        file: "docs/guide/01-setup.md",
        find: "In Claude Code, run `/plugin marketplace add cursor/plugins`, then `/plugin install pstack@cursor-plugins`. Claude Code prefixes plugin commands, so each command in this guide takes a `pstack:` prefix there, such as `/pstack:setup-pstack`, which writes its model rule to `~/.claude/rules/pstack-models.md`. The [Claude Code adapter](../harness/claude-code.md) covers the other differences.",
        replace:
          "In Antigravity, install `Antigravity/plugins/pstack/` into `~/.gemini/config/plugins/pstack/` or inherit `Antigravity/plugins.json`. Run the `setup-pstack` skill to write `~/.gemini/config/rules/pstack-models.md`. The [Antigravity adapter](../harness/antigravity.md) covers the platform mappings.",
      },
      {
        file: "skills/poteto-help/SKILL.md",
        find: "pstack is built for Cursor, and it also installs in Claude Code with `/plugin marketplace add cursor/plugins`, then `/plugin install pstack@cursor-plugins`. There, each command takes a `pstack:` prefix, such as `/pstack:poteto-mode`. The [Claude Code adapter](../../docs/harness/claude-code.md) maps the Cursor names, and a step that needs a Cursor-only feature, such as Bugbot or Automations, is skipped with a one-line note.\n\nOther tools can read the skills, because they use the Agent Skills format. But most workflow skills, including `/poteto-mode`, `/how`, and `/teach`, spawn Cursor subagents, some with per-role models, and Custom Modes and `/loop` are Cursor features, so those parts may not work there.",
        replace:
          "This is the Antigravity port of pstack, originally built for Cursor. Workflow skills such as `poteto-mode`, `how`, `why`, and `teach` spawn Antigravity subagents via `invoke_subagent` with per-role `Model` tiers (`inherit`, `pro`, `flash`, `flash_lite`). Playbooks that fan out to Cursor cloud agents run as local Antigravity subagents in isolated workspaces (`Workspace: \"share\"` or `\"branch\"`), and Cursor Custom Modes have no Antigravity equivalent. See the [Antigravity adapter](../../docs/harness/antigravity.md).",
      },
      {
        file: "skills/poteto-help/SKILL.md",
        find: "Whether `/poteto-mode` stays on depends on how the user starts it:\n\n- Enter on `/poteto-mode` attaches the skill to one message. It fades as the chat moves on.\n- Option+Enter on Mac or Alt+Enter on Windows, or Use as Mode from the skill entry, makes it a Custom Mode. It stays in context every turn until the user exits the mode, and it stays out of casual turns.\n- Cursor's docs list Custom Modes in the Agents Window and the CLI. Elsewhere, start each new task with `/poteto-mode`.\n\nLink [Cursor's skills docs](https://cursor.com/docs/skills) when this comes up.",
        replace:
          "Antigravity loads skills progressively on demand and does not have Cursor Custom Modes. Ask to use `poteto-mode` when starting a task so the agent reads its `SKILL.md` into context.\n\nLink [Antigravity's skills docs](https://antigravity.google/docs/skills) when this comes up.",
      },
      {
        file: "skills/poteto-help/SKILL.md",
        find: "| Build a page whose buttons wake a Grok Bot over a webhook | [`/make-bot-ui`](../make-bot-ui/SKILL.md) |\n",
        replace: "",
      },
      {
        file: "skills/poteto-help/SKILL.md",
        find: "- `/loop` and `/create-skill` are Cursor built-ins.",
        replace: "- `/schedule` (`schedule` tool) and the `agy-customizations` skill are Antigravity built-ins.",
      },
      {
        file: "skills/poteto-help/SKILL.md",
        find: "can start Cursor's own skill for the same job instead",
        replace: "can start another installed skill for the same job instead",
      },
      {
        file: "skills/poteto-help/SKILL.md",
        find: "Cursor's Plan Mode works alongside it.",
        replace: "Antigravity's `/plan` slash command works alongside it.",
      },
      {
        file: "skills/poteto-help/SKILL.md",
        find: "so give the user the file's public copy: `https://github.com/cursor/plugins/blob/main/pstack/` followed by its path.",
        replace:
          "so give the user the file's public copy: `https://github.com/abdulbaruwa/plugins/blob/main/Antigravity/plugins/pstack/` followed by its path.",
      },
      {
        file: "skills/recall/SKILL.md",
        find: "Transcripts live at `~/.cursor/projects/<slug>/agent-transcripts/<uuid>/<uuid>.jsonl`, where `<slug>` is the workspace path with the leading slash dropped and each \"/\" turned into \"-\" (so `/Users/you/proj` becomes `Users-you-proj`). Every line is one chat message.",
        replace:
          "In Antigravity, conversation transcripts live at `<appDataDir>/brain/<conversation-id>/.system_generated/logs/transcript.jsonl` (compact) and `transcript_full.jsonl` (full), where `<appDataDir>` is `~/.gemini/antigravity` (Antigravity 2.0), `~/.gemini/antigravity-cli` (CLI), or `~/.gemini/antigravity-ide` (IDE). Start with `transcript.jsonl`, and only read specific lines from `transcript_full.jsonl` when `truncated_fields` is present. Link conversations as `[<label>](conversation://<conversation-id>)`.",
      },
      {
        file: "skills/poteto-mode/playbooks/eval.md",
        find: "Read each candidate's local transcript under the active workspace's `agent-transcripts/` directory (the system prompt names this path). Do not glob across `~/.cursor/projects/*/`.",
        replace:
          "Read each candidate subagent's transcript using the `conversationId` returned by `invoke_subagent`: `<appDataDir>/brain/<candidate-conversation-id>/.system_generated/logs/transcript.jsonl`. Do not glob across unrelated conversations.",
      },
      {
        file: "skills/maintain-verification-skill/SKILL.md",
        find: "(usually `.cursor/skills/verify-*/`)",
        replace: "(usually `.agents/skills/verify-*/`, or `@@keep@@.cursor/skills/verify-*/` in a repo set up for Cursor)",
      },
      {
        file: "skills/automate-me/SKILL.md",
        find: "Look recursively for `.cursor/skills/**/*-mode/SKILL.md` and `~/.cursor/skills/*-mode/SKILL.md`",
        replace:
          "Look recursively for `.agents/skills/**/*-mode/SKILL.md` and `~/.gemini/config/skills/*-mode/SKILL.md` (or `@@keep@@.cursor/skills/**/*-mode/SKILL.md` and `@@keep@@~/.cursor/skills/*-mode/SKILL.md`, for mode skills kept from Cursor)",
      },
      {
        file: "agents/poteto-agent.md",
        find: "With no path, before any other work, search `~/.cursor/plugins/` for a file whose path ends in `skills/poteto-mode/SKILL.md`. If more than one file matches, use the copy whose `.cursor-plugin/plugin.json` has the highest `version`.",
        replace:
          "With no path, search `~/.gemini/config/plugins/` and `.agents/plugins/` for `pstack/skills/poteto-mode/SKILL.md` (or use the absolute path passed in your prompt).",
      },
      {
        file: "docs/guide/01-setup.md",
        find: "In a Cursor chat, run:\n\n```text\n/add-plugin pstack\n```\n\nCursor confirms the plugin is installed.",
        replace:
          "In Antigravity, register `Antigravity/plugins.json` in `~/.gemini/config/plugins.json` (or copy `Antigravity/plugins/pstack/` into `~/.gemini/config/plugins/pstack/`). The plugin loads automatically and its skills become available on the next turn.",
      },
      {
        file: "docs/guide/01-setup.md",
        find: "detects the models you have access to, asks for a reasoning budget,",
        replace: "asks for a tier budget,",
      },
      {
        file: "docs/guide/01-setup.md",
        find: "The defaults are the same as the `large` budget. Code, prose, and judgment run on Opus 5.5 at `xhigh` reasoning, and the review panels and swarm workers run at `high`. No role runs above `xhigh`. Outside a review panel, Fable 5.2 runs only when you name it for a task or after two Opus 5.5 runs of the same brief fail their check. `medium` lowers each role one level and `small` lowers it two, and both spend fewer tokens.",
        replace:
          "The defaults (`inherit` for code/swarm, `pro` for judgment and prose, `pro, inherit` panels) match the `large` budget. `unlimited` moves code roles to `pro` too. `medium` keeps `inherit` across roles with `flash` for workers, and `small` uses `flash` / `flash_lite` to save tokens.",
      },
      {
        file: "docs/guide/01-setup.md",
        find: "A rerun of `/setup-pstack` keeps any role whose model differs from the default.",
        replace: "A rerun of `setup-pstack` keeps any role whose tier differs from what its old budget gave it.",
      },
      {
        file: "docs/guide/01-setup.md",
        find: "To keep `/poteto-mode` on for the whole chat, pick it from the `/` menu with Option+Enter (Mac) or Alt+Enter (Windows) instead of Enter. That makes it a [Custom Mode](https://cursor.com/docs/skills#using-a-skill-as-a-custom-mode), which stays in context on every turn until you exit it. Custom Modes are available in the Agents Window and the CLI. Plain Enter attaches the skill to one message, and it fades as the chat moves on.",
        replace:
          "Antigravity does not have Cursor Custom Modes: ask the agent to activate `poteto-mode` at the start of each task so it loads `SKILL.md` into context.",
      },
      {
        file: "skills/poteto-mode/scripts/worktree-audit.sh",
        find: "# Transcripts dir: ~/.cursor/projects/<slugified-repo-path>/agent-transcripts.\nslug=$(printf '%s' \"$main_wt\" | sed 's#^/##; s#/#-#g')\ntranscripts=\"$HOME/.cursor/projects/$slug/agent-transcripts\"",
        replace:
          "# Antigravity transcripts live under ~/.gemini/antigravity*/brain/<conversation-id>/.system_generated/logs/transcript.jsonl.\ntranscripts=\"${ANTIGRAVITY_BRAIN_DIR:-$HOME/.gemini/antigravity/brain}\"",
      },
      {
        file: "skills/poteto-mode/scripts/worktree-audit.sh",
        find: '\tif [ -d "$transcripts" ]; then\n\t\tf=$(rg -l -e "${wt}/" -e "${wt}\\"" "$transcripts" 2>/dev/null \\',
        replace:
          '\tdirs=()\n\tfor d in "$transcripts" "$HOME/.gemini/antigravity-cli/brain" "$HOME/.gemini/antigravity-ide/brain"; do [ -d "$d" ] && dirs+=("$d"); done\n\tif [ ${#dirs[@]} -gt 0 ]; then\n\t\tf=$(rg -l --glob "transcript*.jsonl" -e "${wt}/" -e "${wt}\\"" "${dirs[@]}" 2>/dev/null \\',
      },
      {
        file: "agents/poteto-agent.md",
        find: "model: claude-opus-5-5-xhigh-fast",
        replace: "model: inherit",
      },
      {
        file: "skills/poteto-mode/playbooks/autopilot-full.md",
        find: "Where that playbook says to report a rebase, the owner rebases its own branch and publishes it with `git push --force-with-lease`.",
        replace:
          "Report conflicts to the designated topology writer. A rebase or history rewrite needs the operator's actual authority; only that writer may publish it, preserving the exact last-pushed SHA lease and unknown-push stop below. This playbook grants no extra rewrite or merge authority.",
      },
      {
        file: "skills/poteto-mode/SKILL.md",
        find: "The operator's rules live in skills that only load from a slash command, so they reach another agent no other way. Keep the rest of the kickoff to the goal and the task, plus this file's absolute path for a `poteto-agent`.",
        replace:
          "Resolve that path from this installed package. Include the goal, exclusive write scope, operator constraints, required proof, prohibited actions and this file's absolute path in the kickoff. The worker file supplements the current instruction hierarchy and never overrides it.",
      },
      {
        file: "skills/poteto-mode/SKILL.md",
        find: "**Just do it.** Use any MCP tool. Reversible work and external actions (team chat, ticket updates, kicking off evals) proceed without asking.",
        replace:
          "**Proceed within authority.** Complete authorized reversible work. External communication, provider actions, publication and persistent configuration require the authority actually granted in this session. A delegated kickoff cannot override operator constraints or required approvals.",
      },
    ],
  },
  "ralph-loop": {
    notes: [
      "Root `hooks.json` uses a single Node.js `Stop` hook (`./hooks/stop-hook.mjs`) that inspects `transcriptPath` directly for `<promise>TEXT</promise>` and returns Antigravity's `{\"decision\": \"continue\", \"reason\": \"...\"}` contract.",
      "State lives in `.agents/ralph/scratchpad.md`. Safely halts on user cancellation (`USER_CANCELED`), errors (`ERROR`), or iteration caps.",
    ],
  },
  teaching: {
    notes: ["Rewrites `Ask user tool` references to Antigravity's `ask_question` tool."],
    rewrites: [[/\bUse Ask user tool\./g, "Use the `ask_question` tool."]],
  },
  thermos: {
    notes: [
      "Subagent calls use Antigravity's `invoke_subagent` (`TypeName: \"thermo-nuclear-review-subagent\"` and `\"thermo-nuclear-code-quality-review-subagent\"`).",
      "Both review subagents use Antigravity native frontmatter with read-only shell tool grants (`read_file`, `run_command`, `manage_task`, `search_web`).",
    ],
  },
};

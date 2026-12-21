#!/usr/bin/env node
// Builds the Antigravity workflow plugins in Antigravity/ from the Cursor plugins at the repo root.
//
//   node Antigravity/scripts/build.mjs              regenerate Antigravity/plugins, Antigravity/plugins.json, and Antigravity/README.md
//   node Antigravity/scripts/build.mjs --lock       regenerate, then record the upstream files behind each override as reviewed
//   node Antigravity/scripts/build.mjs --check      read-only: exit 1 if the committed output is stale or an override's upstream changed
//   node Antigravity/scripts/build.mjs --validate   read-only: validate every generated plugin against Antigravity's plugin/skill/agent/rule/hook schemas
//   node Antigravity/scripts/build.mjs --residuals  read-only: list leftover Cursor-specific lines in the committed output
//
// Porting decisions live in port.config.mjs. Hand-written Antigravity files live in
// Antigravity/overrides/<plugin>/ and replace the converted file of the same path.
// Every build happens in a staging directory first, so a failed build leaves the
// committed output untouched.

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as config from "./port.config.mjs";

const agyRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
if (path.basename(agyRoot) !== "Antigravity" || !fs.existsSync(path.join(agyRoot, "scripts", "port.config.mjs"))) {
  throw new Error(`build.mjs must live in Antigravity/scripts/ (found ${agyRoot}); refusing to touch anything`);
}
const repoRoot = path.resolve(agyRoot, "..");
const overridesRoot = path.join(agyRoot, "overrides");
const lockPath = path.join(overridesRoot, "upstream.lock.json");
const GENERATED = ["plugins", "plugins.json", "README.md"];
const IGNORED_NAMES = new Set([".DS_Store", "node_modules", "__pycache__"]);
const TEXT_FILE = /\.(md|mdc|sh|ts|mjs|js|json|yaml|yml|tsv|txt|html|css|py)$/;

const VALID_PLUGIN_JSON_KEYS = new Set([
  "name",
  "displayName",
  "version",
  "description",
  "logo",
  "suggestedPrompts",
  "author",
  "homepage",
  "repository",
  "disabled",
]);
const VALID_LOGO_EXT = /\.(png|svg|jpe?g|webp)$/i;
const VALID_HOOK_EVENTS = new Set(["SessionStart", "PreToolUse", "PostToolUse", "PreInvocation", "PostInvocation", "Stop"]);
const GROUPED_HOOK_EVENTS = new Set(["PreToolUse", "PostToolUse"]);
const VALID_AGENT_TOOLS = new Set([
  "read_file",
  "edit_file",
  "write_file",
  "run_command",
  "manage_task",
  "search_web",
  "ask_question",
  "invoke_subagent",
  "send_message",
  "manage_subagents",
  "schedule",
]);
const BUILTIN_AGENT_NAMES = new Set(["self", "browser", "research", "image-generator", "deepagent", "review-agent"]);
const MAX_RULE_BYTES = 24_000;

const flags = new Set(process.argv.slice(2));

// --- files -----------------------------------------------------------------

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    throw new Error(`${path.relative(repoRoot, file)}: ${error.message}`);
  }
}

function writeFile(file, content, mode) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  if (mode) fs.chmodSync(file, mode);
}

function writeJson(file, value) {
  writeFile(file, `${JSON.stringify(value, null, 2)}\n`);
}

function walk(dir, base = dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (IGNORED_NAMES.has(entry.name) || (entry.isFile() && /\.py[co]$/.test(entry.name))) return [];
    const full = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`${path.relative(repoRoot, full)}: symlinks are not supported`);
    if (entry.isDirectory()) return walk(full, base);
    if (entry.isFile()) return [path.relative(base, full).split(path.sep).join("/")];
    return [];
  });
}

function sha256(content) {
  return createHash("sha256").update(content).digest("hex");
}

function prune(object) {
  return Object.fromEntries(
    Object.entries(object).filter(([, v]) => v !== undefined && v !== null && !(Array.isArray(v) && v.length === 0)),
  );
}

// --- frontmatter -------------------------------------------------------------

function splitFrontmatter(text) {
  const match = text.match(/^﻿?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
  if (!match) return { lines: null, body: text };
  return { lines: match[1].split(/\r?\n/), body: text.slice(match[0].length) };
}

function joinFrontmatter(lines, body) {
  return lines ? `---\n${lines.join("\n")}\n---\n${body}` : body;
}

function findKey(lines, key) {
  const start = lines.findIndex((line) => line.startsWith(`${key}:`));
  if (start === -1) return null;
  let end = start + 1;
  while (end < lines.length && (/^\s/.test(lines[end]) || /^- /.test(lines[end]) || lines[end].trim() === "")) end++;
  while (end > start + 1 && lines[end - 1].trim() === "") end--;
  const raw = lines[start].slice(key.length + 1).trim();
  let value = raw.replace(/\s+#.*$/, "").trim().replace(/^(["'])(.*)\1$/, "$2");
  if ((raw === ">" || raw === ">-" || raw === "|" || raw === "|-") && end > start + 1) {
    value = lines
      .slice(start + 1, end)
      .map((l) => l.trim())
      .filter(Boolean)
      .join(" ");
  }
  return { start, count: end - start, value };
}

function removeKey(lines, key) {
  const found = findKey(lines, key);
  if (found) lines.splice(found.start, found.count);
  return found?.value;
}

function frontmatterValue(lines, key) {
  return lines ? findKey(lines, key)?.value : undefined;
}

// Antigravity agent frontmatter: name, description, subagent: true, mainAgent: false, tools: [...].
// Drops Cursor-specific model, readonly, is_background, color.
function convertAgentFrontmatter(lines, fileBase) {
  const name = frontmatterValue(lines, "name") ?? fileBase;
  const readonly = removeKey(lines, "readonly");
  removeKey(lines, "model");
  removeKey(lines, "is_background");
  removeKey(lines, "color");
  removeKey(lines, "disallowedTools");
  removeKey(lines, "tools");
  removeKey(lines, "subagent");
  removeKey(lines, "mainAgent");

  if (!findKey(lines, "name")) lines.unshift(`name: ${name}`);

  const tools =
    config.AGENT_TOOL_OVERRIDES[name] ??
    (readonly === "true" ? config.AGENT_TOOLS.readonlyShell : config.AGENT_TOOLS.full);

  lines.push("subagent: true");
  lines.push("mainAgent: false");
  lines.push(`tools: [${tools.join(", ")}]`);
}

// Antigravity skills require `name` matching the directory name and a non-empty `description`.
function convertSkillFrontmatter(lines, dirName) {
  config.STRIP_SKILL_KEYS.forEach((key) => removeKey(lines, key));
  const name = findKey(lines, "name");
  if (!name) {
    lines.unshift(`name: ${dirName}`);
  } else if (name.value !== dirName) {
    lines[name.start] = `name: ${dirName}`;
  }
}

// Expand brace patterns like **/*.{ts,tsx} into comma-separated globs and prefix workspace-relative patterns.
function normalizeAntigravityGlobs(raw) {
  const items = raw
    .replace(/^\[|\]$/g, "")
    .split(",")
    .map((s) => s.trim().replace(/^["']|["']$/g, ""))
    .filter(Boolean);
  const expanded = [];
  for (const item of items) {
    const brace = item.match(/^(.*)\{([^}]+)\}(.*)$/);
    if (brace) {
      for (const alt of brace[2].split(",")) expanded.push(`${brace[1]}${alt.trim()}${brace[3]}`);
    } else {
      expanded.push(item);
    }
  }
  return expanded
    .map((g) => (g.startsWith("**/") || g.startsWith("/") ? g : `**/${g}`))
    .join(", ");
}

// --- text rewrites -----------------------------------------------------------

function rewriteMarkdown(text, settings, usedRewrites) {
  const sets = settings.rewriteSets ?? config.DEFAULT_REWRITE_SETS;
  let out = text;
  for (const set of sets) {
    for (const [pattern, replacement] of config.REWRITE_SETS[set]) {
      out = out.replace(pattern, replacement);
    }
  }
  (settings.rewrites ?? []).forEach(([pattern, replacement], index) => {
    const next = out.replace(pattern, replacement);
    if (next !== out) usedRewrites.add(index);
    out = next;
  });
  return out.replaceAll(config.KEEP, "");
}

function applyPatches(rel, text, patches, used) {
  let out = text;
  patches.forEach((patch, index) => {
    if (patch.file !== rel || !out.includes(patch.find)) return;
    out = out.split(patch.find).join(patch.replace);
    used.add(index);
  });
  return out;
}

function prependNotes(rel, text, prepends, used) {
  let out = text;
  prepends.forEach((note, index) => {
    if (note.file !== rel) return;
    const { lines, body } = splitFrontmatter(out);
    const heading = body.match(/^(\s*# [^\n]*\n)/);
    const head = heading ? heading[1] : "";
    out = joinFrontmatter(lines, `${head}${head ? "\n" : ""}${note.text}\n\n${body.slice(head.length).replace(/^\n+/, "")}`);
    used.add(index);
  });
  return out;
}

// --- components --------------------------------------------------------------

// Convert Cursor `.mdc` rules into native Antigravity plugin rules:
// - alwaysApply: true → consolidated into `rules/AGENTS.md` (plain markdown, no frontmatter)
// - globs → `rules/<name>.md` with `trigger: glob`
// - description only → `rules/<name>.md` with `trigger: model_decision`
// - neither → `rules/<name>.md` with `trigger: manual`
function writeAntigravityRules(rules, outDir) {
  const alwaysOnBodies = [];
  for (const { rel, text } of rules) {
    const { lines, body } = splitFrontmatter(text);
    const base = path.posix.basename(rel, path.posix.extname(rel));
    const alwaysApply = frontmatterValue(lines, "alwaysApply") === "true";
    const globs = frontmatterValue(lines, "globs");
    const description = frontmatterValue(lines, "description");

    if (alwaysApply) {
      alwaysOnBodies.push(body.trim());
      continue;
    }

    const fm = [];
    if (globs) {
      fm.push("trigger: glob");
      fm.push(`globs: ${normalizeAntigravityGlobs(globs)}`);
      if (description) fm.push(`description: ${JSON.stringify(description)}`);
    } else if (description) {
      fm.push("trigger: model_decision");
      fm.push(`description: ${JSON.stringify(description)}`);
    } else {
      fm.push("trigger: manual");
    }
    writeFile(path.join(outDir, "rules", `${base}.md`), `---\n${fm.join("\n")}\n---\n\n${body.trimStart()}`);
  }

  if (alwaysOnBodies.length) {
    const existingAgentsMd = path.join(outDir, "rules", "AGENTS.md");
    const prefix = fs.existsSync(existingAgentsMd) ? `${fs.readFileSync(existingAgentsMd, "utf8").trim()}\n\n` : "";
    writeFile(existingAgentsMd, `${prefix}${alwaysOnBodies.join("\n\n---\n\n")}\n`);
  }
}

function sanitizeAuthor(author) {
  if (!author) return undefined;
  if (typeof author === "string") return author;
  if (typeof author === "object" && author.name) {
    const url = typeof author.url === "string" && author.url.startsWith("https://") ? author.url : undefined;
    return url ? { name: author.name, url } : { name: author.name };
  }
  return undefined;
}

function sanitizeHttpsUrl(value) {
  return typeof value === "string" && value.startsWith("https://") ? value : undefined;
}

function readmeBanner(entry, notes, upstreamBody) {
  const lines = [
    "> [!NOTE]",
    `> **Antigravity port** of [\`${entry.source}/\`](../../../${entry.source}/), generated by [\`Antigravity/scripts/build.mjs\`](../../scripts/build.mjs). Edit \`Antigravity/scripts/port.config.mjs\` or \`Antigravity/overrides/\`, not this folder.`,
    ">",
    `> Install: copy this folder to \`~/.gemini/config/plugins/${entry.name}/\` (or \`.agents/plugins/${entry.name}/\`), or inherit \`Antigravity/plugins.json\` from \`~/.gemini/config/plugins.json\`.`,
  ];
  if (notes.length) lines.push(">", "> Changes from the Cursor version:", ...notes.map((n) => `> - ${n}`));
  if (upstreamBody) lines.push(">", "> The rest of this page is the upstream Cursor README. Where it disagrees with the notes above, the notes apply.");
  return `${lines.join("\n")}\n\n`;
}

// Relative Markdown links whose target exists upstream but not in the port were broken by the port.
function brokenLinks(outDir, srcDir) {
  const broken = [];
  for (const rel of walk(outDir)) {
    if (!rel.endsWith(".md") || /(^|\/)(README|CHANGELOG)\.md$/.test(rel)) continue;
    const text = fs.readFileSync(path.join(outDir, rel), "utf8");
    for (const [, target] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^([a-z]+:|#|\/|~|<|\$)/i.test(target)) continue;
      const file = decodeURI(target.split("#")[0]);
      if (!file) continue;
      const linked = path.posix.normalize(path.posix.join(path.posix.dirname(rel), file));
      if (linked.startsWith("..")) continue;
      if (!fs.existsSync(path.join(outDir, linked)) && fs.existsSync(path.join(srcDir, linked))) {
        broken.push(`${rel} → ${target}`);
      }
    }
  }
  return broken;
}

function contentVersion(outDir, upstreamVersion) {
  const hash = createHash("sha256");
  for (const rel of walk(outDir).sort()) {
    if (rel === "plugin.json") continue;
    const full = path.join(outDir, rel);
    hash.update(`${rel}\0${fs.statSync(full).mode & 0o111 ? "x" : "-"}\0`).update(fs.readFileSync(full)).update("\0");
  }
  return `${upstreamVersion ?? "0.0.0"}+antigravity.${hash.digest("hex").slice(0, 8)}`;
}

// --- one plugin ----------------------------------------------------------------

function portPlugin(entry, outRoot, watched) {
  const srcDir = path.join(repoRoot, entry.source);
  const settings = config.PLUGINS[entry.name] ?? {};
  const relOut = `plugins/${entry.name}`;
  const outDir = path.join(outRoot, relOut);
  const manifest = readJson(path.join(srcDir, ".cursor-plugin", "plugin.json"));
  const exclude = (settings.exclude ?? []).map((p) => p.replace(/\/+$/, ""));
  const patches = settings.patches ?? [];
  const prepends = settings.prepend ?? [];
  const usedPatches = new Set();
  const usedPrepends = new Set();
  const usedRewrites = new Set();
  const processed = new Set();
  const overrideDir = path.join(overridesRoot, entry.name);
  const overrides = new Set(walk(overrideDir));

  const upstream = walk(srcDir).filter((rel) => {
    const top = rel.split("/")[0];
    if ([".cursor-plugin", ".claude-plugin"].includes(top)) return false;
    if (["plugin.json", "mcp.json"].includes(rel)) return false;
    return !exclude.some((prefix) => rel === prefix || rel.startsWith(`${prefix}/`));
  });

  if (overrides.size) {
    for (const rel of upstream) {
      if (overrides.has(rel) || rel.startsWith("hooks/") || rel.startsWith("rules/")) {
        watched[`${entry.source}/${rel}`] = sha256(fs.readFileSync(path.join(srcDir, rel)));
      }
    }
  }

  const rules = [];
  for (const rel of upstream) {
    if (rel.startsWith("hooks/") || overrides.has(rel)) continue;
    // If overrides provide rules/AGENTS.md directly, skip converting upstream .mdc rules for this plugin.
    if (rel.startsWith("rules/") && overrides.has("rules/AGENTS.md")) continue;
    const source = path.join(srcDir, rel);
    const mode = fs.statSync(source).mode & 0o777;
    if (!TEXT_FILE.test(rel)) {
      writeFile(path.join(outDir, rel), fs.readFileSync(source), mode);
      continue;
    }
    processed.add(rel);
    let text = applyPatches(rel, fs.readFileSync(source, "utf8"), patches, usedPatches);
    if (rel.startsWith("rules/") && rel.endsWith(".mdc")) {
      rules.push({ rel, text: rewriteMarkdown(text, settings, usedRewrites) });
      continue;
    }
    if (rel.endsWith(".md") && !/(^|\/)CHANGELOG\.md$/.test(rel)) {
      text = prependNotes(rel, rewriteMarkdown(text, settings, usedRewrites), prepends, usedPrepends);
      const { lines, body } = splitFrontmatter(text);
      if (lines && rel.startsWith("agents/")) convertAgentFrontmatter(lines, path.posix.basename(rel, ".md"));
      if (lines && /^skills\/[^/]+\/SKILL\.md$/.test(rel)) convertSkillFrontmatter(lines, rel.split("/")[1]);
      text = joinFrontmatter(lines, body);
      if (rel === "README.md") text = readmeBanner(entry, settings.notes ?? [], true) + text;
    }
    writeFile(path.join(outDir, rel), text, mode);
  }

  const problems = [];
  patches.forEach((p, i) => {
    if (usedPatches.has(i)) return;
    problems.push(
      processed.has(p.file)
        ? `patch for ${p.file} no longer matches upstream: ${JSON.stringify(p.find.slice(0, 80))}…`
        : `patch targets ${p.file}, which the port does not convert (missing, excluded, binary, under hooks/, or overridden)`,
    );
  });
  prepends.forEach((p, i) => usedPrepends.has(i) || problems.push(`prepend targets ${p.file}, which the port does not convert`));
  (settings.rewrites ?? []).forEach(([pattern], i) => usedRewrites.has(i) || problems.push(`rewrite ${pattern} matched nothing`));
  if (problems.length) throw new Error(`${entry.name}: update port.config.mjs:\n  ${problems.join("\n  ")}`);

  for (const rel of overrides) {
    const source = path.join(overrideDir, rel);
    if (rel.startsWith("rules/") && rel.endsWith(".mdc")) {
      rules.push({ rel, text: fs.readFileSync(source, "utf8") });
      continue;
    }
    const content =
      rel === "README.md"
        ? readmeBanner(entry, settings.notes ?? [], false) + fs.readFileSync(source, "utf8")
        : fs.readFileSync(source);
    writeFile(path.join(outDir, rel), content, fs.statSync(source).mode & 0o777);
  }

  if (upstream.includes("hooks/hooks.json") && !overrides.has("hooks.json")) {
    throw new Error(`${entry.name}: Cursor hooks need an Antigravity port in overrides/${entry.name}/hooks.json`);
  }

  if (rules.length) writeAntigravityRules(rules, outDir);

  const logoRel = manifest.logo ? manifest.logo.replace(/^\.\//, "") : undefined;
  const logo =
    logoRel && !/^https?:/.test(logoRel) && VALID_LOGO_EXT.test(logoRel) && fs.existsSync(path.join(outDir, logoRel))
      ? logoRel
      : undefined;

  const version = contentVersion(outDir, manifest.version);
  writeJson(
    path.join(outDir, "plugin.json"),
    prune({
      name: manifest.name,
      displayName: manifest.displayName,
      version,
      description: manifest.description,
      logo,
      author: sanitizeAuthor(manifest.author),
      homepage: sanitizeHttpsUrl(manifest.homepage),
      repository: sanitizeHttpsUrl(manifest.repository),
    }),
  );

  const skillCount = walk(path.join(outDir, "skills")).filter((r) => /^[^/]+\/SKILL\.md$/.test(r)).length;
  const agentCount = walk(path.join(outDir, "agents")).filter((r) => r.endsWith(".md")).length;
  const ruleCount = walk(path.join(outDir, "rules")).filter((r) => r.endsWith(".md")).length;
  const hasHooks = fs.existsSync(path.join(outDir, "hooks.json"));

  return {
    name: entry.name,
    source: `./${relOut}`,
    description: manifest.description,
    version,
    displayName: manifest.displayName ?? entry.name,
    notes: settings.notes ?? [],
    skillCount,
    agentCount,
    ruleCount,
    hasHooks,
    brokenLinks: brokenLinks(outDir, srcDir),
  };
}

// --- README ------------------------------------------------------------------

const cell = (value) => String(value ?? "").replace(/\r?\n/g, " ").replace(/\|/g, "\\|");
const row = (cells) => `| ${cells.map(cell).join(" | ")} |`;

function renderReadme(ported) {
  const totalSkills = ported.reduce((sum, p) => sum + p.skillCount, 0);
  const totalAgents = ported.reduce((sum, p) => sum + p.agentCount, 0);
  const hookPlugins = ported.filter((p) => p.hasHooks).length;
  const notes = (p) => (p.notes.length ? p.notes.join(" ") : "Ported as-is.");

  return `# Antigravity port

Native Google Antigravity versions of the **${ported.length}** first-party workflow plugins in this repository: **${totalSkills}** skills, **${totalAgents}** subagents, native \`rules/AGENTS.md\` rules, and **${hookPlugins}** lifecycle hook bundles.

> [!IMPORTANT]
> Everything in \`plugins/\`, \`plugins.json\`, and this README is generated. To change a plugin, edit [\`scripts/port.config.mjs\`](scripts/port.config.mjs) or add a file under [\`overrides/<plugin>/\`](overrides/), then rebuild.

## Install

### Option 1: Register all plugins via \`plugins.json\`

Add an \`inherits\` entry to \`~/.gemini/config/plugins.json\` (global) or \`.agents/plugins.json\` (workspace) pointing to this repository's [\`Antigravity/plugins.json\`](plugins.json):

\`\`\`json
{
  "inherits": [
    {
      "path": "/absolute/path/to/plugins/Antigravity/plugins.json",
      "include_only": ["pstack", "thermos", "cursor-team-kit"]
    }
  ]
}
\`\`\`

Omit \`include_only\` to load all ${ported.length} plugins, or use \`exclude\` to skip specific ones. Because \`Antigravity/plugins.json\` uses a relative path (\`Antigravity/plugins\`), it also works directly if you inherit it from inside a checkout of this repository; for global use from other workspaces, either point an \`entries\` path at \`/absolute/path/to/plugins/Antigravity/plugins\` or copy individual plugins below.

### Option 2: Install selected plugins directly

Copy or symlink any plugin directory from \`Antigravity/plugins/<name>/\` into your global or workspace plugins folder:

\`\`\`bash
cp -R Antigravity/plugins/pstack ~/.gemini/config/plugins/pstack
\`\`\`

Antigravity discovers plugins in \`~/.gemini/config/plugins/\` (machine-local) and \`.agents/plugins/\` (project-scoped) automatically; skills and rules take effect on the next turn, and you can toggle plugins on/off in the Plugins Manager.

> [!NOTE]
> \`cursor-team-kit\` and \`pr-review-canvas\` both ship a \`pr-review-canvas\` skill, and \`cursor-team-kit\` and \`thermos\` both ship a \`thermo-nuclear-code-quality-review\` skill. Install only the plugins you intend to use.

## Rebuild and validate

\`\`\`bash
node Antigravity/scripts/build.mjs
\`\`\`

Requires only Node.js 20+. The build writes into a staging directory first and swaps output atomically only when every patch, rewrite, and relative link succeeds.

| Command | What it does |
| --- | --- |
| \`node Antigravity/scripts/build.mjs\` | Regenerate \`Antigravity/plugins/\`, \`Antigravity/plugins.json\`, and \`Antigravity/README.md\`. |
| \`node Antigravity/scripts/build.mjs --check\` | Read-only. Exits 1 if committed output is stale or an upstream file behind \`overrides/\` changed since \`--lock\`. |
| \`node Antigravity/scripts/build.mjs --lock\` | Rebuild and record SHA-256 locks for upstream files behind \`overrides/\`. |
| \`node Antigravity/scripts/build.mjs --validate\` | Read-only. Validate every generated \`plugin.json\`, \`SKILL.md\`, agent, rule, and root \`hooks.json\` against Antigravity's schemas. |
| \`node Antigravity/scripts/build.mjs --residuals\` | Read-only. List lines in generated files that still mention Cursor, Grok, \`.cursor/\`, or Cursor-only tool parameters. |
| \`node --test Antigravity/scripts/test_port.mjs\` | Run unit and integration tests for generated plugins and native Antigravity hook scripts. |

## How the port maps Cursor to Antigravity

| Cursor | Antigravity |
| --- | --- |
| \`.cursor-plugin/plugin.json\` | Root \`plugin.json\` (only Antigravity-recognized fields; relative \`logo\`; version \`+antigravity.<hash>\`) |
| \`.cursor-plugin/marketplace.json\` | \`Antigravity/plugins.json\` (\`entries\` registry) + standalone folders under \`Antigravity/plugins/\` |
| \`skills/<name>/SKILL.md\` | \`skills/<name>/SKILL.md\` (\`name\` matches folder name, non-empty \`description\`, Cursor-only keys stripped) |
| \`rules/*.mdc\` (\`alwaysApply: true\`) | Native \`rules/AGENTS.md\` (plain Markdown, always active while the plugin is enabled, ≤ 24 KB) |
| \`rules/*.mdc\` (\`globs\` / \`description\`) | \`rules/<name>.md\` with \`trigger: glob\` or \`trigger: model_decision\` |
| \`agents/<name>.md\` (\`model\`, \`readonly\`, \`is_background\`) | Native \`agents/<name>.md\` with \`subagent: true\`, \`mainAgent: false\`, and explicit Antigravity \`tools: [...]\` |
| \`hooks/hooks.json\` (\`afterFileEdit\`, \`stop\`, \`followup_message\`) | Root \`hooks.json\` (\`PostToolUse\`, \`Stop\` with \`{"decision": "continue", "reason": "..."}\`, camelCase stdin, Node.js scripts) |
| \`Task\` tool, \`AskQuestion\`, \`subagent_type: "explore"\` / \`"generalPurpose"\` | \`invoke_subagent\`, \`ask_question\`, \`TypeName: "research"\` / \`"self"\` |
| Task \`resume\`, \`environment: "cloud"\` | \`send_message\`, \`Workspace: "share"\` / \`"branch"\` |
| Cursor \`/loop\` | Antigravity \`schedule\` tool (\`/schedule\`) |
| \`.cursor/rules/\`, \`.cursor/skills/\`, \`~/.cursor/plugins/\` | \`.agents/rules/\`, \`.agents/skills/\`, \`GEMINI.md\`/\`AGENTS.md\`, \`~/.gemini/config/plugins/\` |
| \`~/.cursor/projects/<slug>/agent-transcripts/\` | \`<appDataDir>/brain/<conversation-id>/.system_generated/logs/transcript.jsonl\` |
| Canvas skills | Self-contained HTML pages (plus optional \`generative_ui\`) |
| \`CHANGELOG.md\` | Copied unchanged (upstream history) |

## Workflow plugins

${row(["Plugin", "Skills", "Agents", "Rules", "Hooks", "Changes from Cursor"])}
${row(["---", "---:", "---:", "---:", ":---:", "---"])}
${ported
  .map((p) =>
    row([
      `[${p.displayName}](${p.source.slice(2)}/)`,
      p.skillCount,
      p.agentCount,
      p.ruleCount,
      p.hasHooks ? "Yes" : "—",
      notes(p),
    ]),
  )
  .join("\n")}
`;
}

// --- build -------------------------------------------------------------------

function build(outRoot) {
  const cursorMarketplace = readJson(path.join(repoRoot, ".cursor-plugin", "marketplace.json"));
  const entries = cursorMarketplace.plugins
    .map((p) => ({ name: p.name, source: p.source.replace(/^\.\//, "") }))
    .filter((p) => !p.source.startsWith("third_party/"));

  const known = new Set(entries.map((p) => p.name));
  for (const name of Object.keys(config.PLUGINS)) {
    if (!known.has(name)) throw new Error(`port.config.mjs names "${name}", which is not a first-party workflow plugin`);
  }
  for (const dir of new Set(walk(overridesRoot).filter((rel) => rel.includes("/")).map((rel) => rel.split("/")[0]))) {
    if (!known.has(dir)) throw new Error(`overrides/${dir} matches no ported workflow plugin`);
  }

  config.ported.clear();
  for (const entry of entries) config.ported.add(entry.name);

  const watched = {};
  const ported = entries.map((entry) => portPlugin(entry, outRoot, watched));

  const broken = ported.flatMap((p) => p.brokenLinks.map((link) => `${p.source.slice(2)}/${link}`));
  if (broken.length) throw new Error(`The port broke these links (patch or rewrite them away):\n  ${broken.join("\n  ")}`);

  writeJson(path.join(outRoot, "plugins.json"), {
    entries: [{ path: "Antigravity/plugins" }],
  });
  writeFile(path.join(outRoot, "README.md"), renderReadme(ported));
  return { ported, watched };
}

function staged(use) {
  const stage = fs.mkdtempSync(path.join(agyRoot, ".build-"));
  try {
    return use(stage, build(stage));
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}

function snapshot(root) {
  const files = new Map();
  for (const rel of GENERATED) {
    const full = path.join(root, rel);
    if (!fs.existsSync(full)) continue;
    const list = fs.statSync(full).isDirectory() ? walk(full).map((f) => `${rel}/${f}`) : [rel];
    for (const f of list) {
      const file = path.join(root, f);
      files.set(f, `${fs.statSync(file).mode & 0o111 ? "x" : "-"} ${sha256(fs.readFileSync(file))}`);
    }
  }
  return files;
}

function lockDrift(watched) {
  const lock = fs.existsSync(lockPath) ? readJson(lockPath) : {};
  return Object.keys({ ...watched, ...lock })
    .filter((f) => watched[f] !== lock[f])
    .sort();
}

const RESIDUAL =
  /\bcursor\b|\.cursor\/|\bgrok\b|\bcomposer\b|readonly: |generalPurpose|\bAsk mode\b|Custom Mode|agent-transcripts|cloud agents?\b|environment: "|\bresume\b|subagent_type:|AskQuestion|AskUserQuestion|CLAUDE_PLUGIN_ROOT|CLAUDE_SKILL_DIR|\.claude\//i;

function residuals() {
  const hits = [];
  for (const rel of walk(agyRoot)) {
    if (!/\.(md|sh|mjs)$/.test(rel) || !/^plugins\//.test(rel) || /(README|CHANGELOG)\.md$/.test(rel)) continue;
    const settings = config.PLUGINS[rel.split("/")[1]] ?? {};
    if ((settings.rewriteSets ?? config.DEFAULT_REWRITE_SETS).length === 0) continue;
    fs.readFileSync(path.join(agyRoot, rel), "utf8")
      .split("\n")
      .forEach((line, i) => {
        if (RESIDUAL.test(line) && !line.startsWith("> ")) hits.push(`${rel}:${i + 1}: ${line.trim().slice(0, 200)}`);
      });
  }
  return hits;
}

// --- native Antigravity schema validator -------------------------------------

function validate() {
  const errors = [];
  const err = (msg) => errors.push(msg);

  const pluginsJsonPath = path.join(agyRoot, "plugins.json");
  if (!fs.existsSync(pluginsJsonPath)) {
    err("Missing Antigravity/plugins.json");
  } else {
    const pj = readJson(pluginsJsonPath);
    if (!Array.isArray(pj.entries) || pj.entries.length === 0) err("plugins.json must declare a non-empty entries array");
  }

  const pluginsDir = path.join(agyRoot, "plugins");
  if (!fs.existsSync(pluginsDir)) {
    err("Missing Antigravity/plugins directory");
    return reportValidation(errors, 0, 0, 0, 0);
  }

  const seenPluginNames = new Set();
  const seenAgentNames = new Map();
  let pluginCount = 0;
  let skillCount = 0;
  let agentCount = 0;
  let hookCount = 0;

  for (const dirName of fs.readdirSync(pluginsDir).sort()) {
    const pluginDir = path.join(pluginsDir, dirName);
    if (!fs.statSync(pluginDir).isDirectory()) continue;
    pluginCount++;

    // 1. plugin.json at plugin root
    const manifestPath = path.join(pluginDir, "plugin.json");
    if (!fs.existsSync(manifestPath)) {
      err(`${dirName}: missing root plugin.json`);
      continue;
    }
    if (fs.existsSync(path.join(pluginDir, ".cursor-plugin")) || fs.existsSync(path.join(pluginDir, ".claude-plugin"))) {
      err(`${dirName}: stale .cursor-plugin or .claude-plugin directory present`);
    }
    const manifest = readJson(manifestPath);
    for (const key of Object.keys(manifest)) {
      if (!VALID_PLUGIN_JSON_KEYS.has(key)) err(`${dirName}/plugin.json: unsupported top-level key "${key}"`);
    }
    if (!manifest.name || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(manifest.name)) {
      err(`${dirName}/plugin.json: invalid name "${manifest.name}"`);
    } else if (seenPluginNames.has(manifest.name)) {
      err(`${dirName}/plugin.json: duplicate plugin name "${manifest.name}"`);
    } else {
      seenPluginNames.add(manifest.name);
    }
    if (!manifest.description || !manifest.description.trim()) err(`${dirName}/plugin.json: missing description`);
    if (manifest.logo) {
      if (/^https?:|^\//.test(manifest.logo) || manifest.logo.startsWith("./")) {
        err(`${dirName}/plugin.json: logo "${manifest.logo}" must be a clean relative path without ./ or URL`);
      }
      if (!VALID_LOGO_EXT.test(manifest.logo)) err(`${dirName}/plugin.json: unsupported logo extension "${manifest.logo}"`);
      if (!fs.existsSync(path.join(pluginDir, manifest.logo))) err(`${dirName}/plugin.json: logo "${manifest.logo}" does not exist`);
    }
    if (manifest.homepage && !manifest.homepage.startsWith("https://")) err(`${dirName}/plugin.json: homepage must start with https://`);
    if (manifest.repository) {
      const repoUrl = typeof manifest.repository === "string" ? manifest.repository : manifest.repository.url;
      if (!repoUrl || !repoUrl.startsWith("https://")) err(`${dirName}/plugin.json: repository URL must start with https://`);
    }

    // 2. skills/<skill>/SKILL.md
    const skillsDir = path.join(pluginDir, "skills");
    if (fs.existsSync(skillsDir)) {
      for (const skillFolder of fs.readdirSync(skillsDir).sort()) {
        const skillPath = path.join(skillsDir, skillFolder);
        if (!fs.statSync(skillPath).isDirectory()) continue;
        const skillMd = path.join(skillPath, "SKILL.md");
        if (!fs.existsSync(skillMd)) {
          err(`${dirName}/skills/${skillFolder}: missing SKILL.md`);
          continue;
        }
        skillCount++;
        const { lines } = splitFrontmatter(fs.readFileSync(skillMd, "utf8"));
        if (!lines) {
          err(`${dirName}/skills/${skillFolder}/SKILL.md: missing YAML frontmatter`);
          continue;
        }
        const sName = frontmatterValue(lines, "name");
        const sDesc = frontmatterValue(lines, "description");
        if (sName !== skillFolder) err(`${dirName}/skills/${skillFolder}/SKILL.md: name "${sName}" does not match folder "${skillFolder}"`);
        if (!sDesc || !sDesc.trim()) err(`${dirName}/skills/${skillFolder}/SKILL.md: missing description`);
        for (const bad of config.STRIP_SKILL_KEYS) {
          if (findKey(lines, bad)) err(`${dirName}/skills/${skillFolder}/SKILL.md: unexpected Cursor/Claude frontmatter key "${bad}"`);
        }
      }
    }

    // 3. agents/*.md
    const agentsDir = path.join(pluginDir, "agents");
    if (fs.existsSync(agentsDir)) {
      for (const agentFile of fs.readdirSync(agentsDir).filter((f) => f.endsWith(".md")).sort()) {
        agentCount++;
        const full = path.join(agentsDir, agentFile);
        const { lines } = splitFrontmatter(fs.readFileSync(full, "utf8"));
        if (!lines) {
          err(`${dirName}/agents/${agentFile}: missing YAML frontmatter`);
          continue;
        }
        const aName = frontmatterValue(lines, "name");
        const aDesc = frontmatterValue(lines, "description");
        if (!aName) err(`${dirName}/agents/${agentFile}: missing name`);
        if (BUILTIN_AGENT_NAMES.has(aName)) err(`${dirName}/agents/${agentFile}: clashes with built-in agent "${aName}"`);
        if (seenAgentNames.has(aName)) err(`${dirName}/agents/${agentFile}: duplicate agent "${aName}" (also in ${seenAgentNames.get(aName)})`);
        else seenAgentNames.set(aName, dirName);
        if (!aDesc) err(`${dirName}/agents/${agentFile}: missing description`);
        if (frontmatterValue(lines, "subagent") !== "true") err(`${dirName}/agents/${agentFile}: must set subagent: true`);
        if (frontmatterValue(lines, "mainAgent") !== "false") err(`${dirName}/agents/${agentFile}: must set mainAgent: false`);
        for (const forbidden of ["model", "readonly", "is_background", "color", "disallowedTools"]) {
          if (findKey(lines, forbidden)) err(`${dirName}/agents/${agentFile}: forbidden key "${forbidden}"`);
        }
        const toolsRaw = frontmatterValue(lines, "tools");
        if (!toolsRaw) {
          err(`${dirName}/agents/${agentFile}: missing tools list`);
        } else {
          const parsedTools = toolsRaw
            .replace(/^\[|\]$/g, "")
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean);
          if (parsedTools.length === 0) err(`${dirName}/agents/${agentFile}: empty tools list`);
          for (const tool of parsedTools) {
            if (!VALID_AGENT_TOOLS.has(tool)) err(`${dirName}/agents/${agentFile}: unrecognized Antigravity tool "${tool}"`);
          }
        }
      }
    }

    // 4. rules/*.md
    const rulesDir = path.join(pluginDir, "rules");
    if (fs.existsSync(rulesDir)) {
      for (const ruleFile of fs.readdirSync(rulesDir).sort()) {
        if (ruleFile.endsWith(".mdc")) err(`${dirName}/rules/${ruleFile}: unconverted .mdc file`);
        if (!ruleFile.endsWith(".md")) continue;
        const full = path.join(rulesDir, ruleFile);
        const bytes = fs.statSync(full).size;
        if (bytes > MAX_RULE_BYTES) err(`${dirName}/rules/${ruleFile}: exceeds Antigravity 24,000-byte limit (${bytes} bytes)`);
        const { lines } = splitFrontmatter(fs.readFileSync(full, "utf8"));
        if (ruleFile === "AGENTS.md" || ruleFile === "GEMINI.md") {
          if (lines) err(`${dirName}/rules/${ruleFile}: should be plain Markdown without frontmatter`);
        } else {
          const trigger = frontmatterValue(lines, "trigger");
          if (!["always_on", "glob", "model_decision", "manual"].includes(trigger)) {
            err(`${dirName}/rules/${ruleFile}: invalid or missing trigger "${trigger}"`);
          }
        }
      }
    }

    // 5. hooks.json at plugin root (never hooks/hooks.json)
    if (fs.existsSync(path.join(pluginDir, "hooks", "hooks.json"))) {
      err(`${dirName}: hooks/hooks.json found; Antigravity strictly loads hooks.json from the plugin root`);
    }
    const hooksPath = path.join(pluginDir, "hooks.json");
    if (fs.existsSync(hooksPath)) {
      hookCount++;
      const hooksJson = readJson(hooksPath);
      if (typeof hooksJson !== "object" || hooksJson === null || Array.isArray(hooksJson) || "hooks" in hooksJson) {
        err(`${dirName}/hooks.json: must be a top-level map of named hooks (not wrapped in {"hooks": ...})`);
      } else {
        for (const [hookName, spec] of Object.entries(hooksJson)) {
          if (typeof spec !== "object" || spec === null) {
            err(`${dirName}/hooks.json[${hookName}]: must be an object`);
            continue;
          }
          for (const [key, entries] of Object.entries(spec)) {
            if (key === "enabled") continue;
            if (!VALID_HOOK_EVENTS.has(key)) {
              err(`${dirName}/hooks.json[${hookName}]: unsupported event "${key}"`);
              continue;
            }
            if (!Array.isArray(entries)) {
              err(`${dirName}/hooks.json[${hookName}].${key}: must be an array`);
              continue;
            }
            const handlers = GROUPED_HOOK_EVENTS.has(key)
              ? entries.flatMap((group) => {
                  if (typeof group.matcher !== "string" || !Array.isArray(group.hooks)) {
                    err(`${dirName}/hooks.json[${hookName}].${key}: entries must have matcher string and hooks array`);
                    return [];
                  }
                  return group.hooks;
                })
              : entries;
            for (const handler of handlers) {
              if (!handler || typeof handler.command !== "string" || !handler.command.trim()) {
                err(`${dirName}/hooks.json[${hookName}].${key}: handler missing command`);
                continue;
              }
              if (handler.type && handler.type !== "command") {
                err(`${dirName}/hooks.json[${hookName}].${key}: only type "command" is supported`);
              }
              const relScripts = [...handler.command.matchAll(/\.\/[^\s"']+/g)].map((m) => m[0]);
              for (const relScript of relScripts) {
                const absScript = path.join(pluginDir, relScript);
                if (!fs.existsSync(absScript)) {
                  err(`${dirName}/hooks.json[${hookName}].${key}: referenced script "${relScript}" does not exist`);
                } else if (relScript.endsWith(".mjs") || relScript.endsWith(".js")) {
                  try {
                    execFileSync(process.execPath, ["--check", absScript], { stdio: "pipe" });
                  } catch (e) {
                    err(`${dirName}/${relScript}: JS syntax error: ${e.stderr?.toString() ?? e.message}`);
                  }
                } else if (relScript.endsWith(".sh")) {
                  try {
                    execFileSync("bash", ["-n", absScript], { stdio: "pipe" });
                  } catch (e) {
                    err(`${dirName}/${relScript}: bash syntax error: ${e.stderr?.toString() ?? e.message}`);
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  return reportValidation(errors, pluginCount, skillCount, agentCount, hookCount);
}

function reportValidation(errors, pluginCount, skillCount, agentCount, hookCount) {
  if (errors.length) {
    console.error(`Antigravity validation failed (${errors.length} error(s)):`);
    for (const e of errors) console.error(`  ✗ ${e}`);
    return false;
  }
  console.log(
    `Antigravity validation passed: ${pluginCount} plugins, ${skillCount} skills, ${agentCount} agents, ${hookCount} hook bundles`,
  );
  return true;
}

// --- main --------------------------------------------------------------------

function main() {
  if (flags.has("--validate") || flags.has("--residuals")) {
    if (flags.has("--residuals")) for (const hit of residuals()) console.log(hit);
    if (flags.has("--validate") && !validate()) process.exit(1);
    return;
  }

  if (flags.has("--check")) {
    const { stale, drift } = staged((stage, { watched }) => {
      const fresh = snapshot(stage);
      const committed = snapshot(agyRoot);
      return {
        stale: [...new Set([...fresh.keys(), ...committed.keys()])].filter((f) => fresh.get(f) !== committed.get(f)).sort(),
        drift: lockDrift(watched),
      };
    });
    if (stale.length) {
      console.error(`Output is stale (${stale.length} files), e.g.:\n  ${stale.slice(0, 10).join("\n  ")}\nRun: node Antigravity/scripts/build.mjs`);
    }
    if (drift.length) {
      console.error(`Upstream changed behind these overrides; review them, then run --lock:\n  ${drift.join("\n  ")}`);
    }
    if (stale.length || drift.length) process.exit(1);
    console.log("Antigravity port is up to date.");
    return;
  }

  const { count, watched } = staged((stage, { ported, watched }) => {
    for (const rel of GENERATED) {
      fs.rmSync(path.join(agyRoot, rel), { recursive: true, force: true });
      if (fs.existsSync(path.join(stage, rel))) fs.renameSync(path.join(stage, rel), path.join(agyRoot, rel));
    }
    return { count: ported.length, watched };
  });
  console.log(`Ported ${count} plugins to ${path.relative(repoRoot, agyRoot)}/`);

  if (flags.has("--lock")) {
    writeJson(lockPath, Object.fromEntries(Object.entries(watched).sort()));
    console.log(`Locked ${Object.keys(watched).length} upstream files behind overrides.`);
  } else {
    const drift = lockDrift(watched);
    if (drift.length) {
      console.warn(`Upstream changed behind these overrides; review them, then run --lock:\n  ${drift.join("\n  ")}`);
    }
  }
}

main();

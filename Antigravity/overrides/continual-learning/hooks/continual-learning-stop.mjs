// Antigravity Stop hook for Continual Learning.
// Counts completed user turns and, once enough turns and time have passed and the
// transcript has advanced, returns {"decision": "continue", "reason": "..."} so
// the agent delegates incremental memory updates to `agents-memory-updater`.
//
// Input (stdin):  { conversationId, workspacePaths, transcriptPath, cwd,
//                   terminationReason, fullyIdle, continuationActive, ... }
// State:          $PLUGIN_DATA/state/<project-slug>.json (cadence)
// Index:          <workspace>/.agents/hooks/state/continual-learning-index.json
// Output (stdout): {"decision": "continue", "reason": "..."} or {}

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const DEFAULT_MIN_TURNS = 10;
const DEFAULT_MIN_MINUTES = 120;
const TRIAL_DEFAULT_MIN_TURNS = 3;
const TRIAL_DEFAULT_MIN_MINUTES = 15;
const TRIAL_DEFAULT_DURATION_MINUTES = 24 * 60;

function followupMessage(transcriptPath, indexPath) {
  return `Run continual learning now: invoke \`agents-memory-updater\` via \`invoke_subagent\` (TypeName: "agents-memory-updater", Role: "Project Memory Updater") for the full memory update flow. The current conversation transcript is \`${transcriptPath}\`. Use incremental transcript processing with index file \`${indexPath}\`: only process transcripts not in the index or whose mtime is newer than indexed mtime. Have the subagent refresh index mtimes, remove entries for deleted transcripts, and update the project's instruction file (\`AGENTS.md\`, or \`GEMINI.md\` when the repo uses \`GEMINI.md\` without \`AGENTS.md\`) only for high-signal recurring user corrections and durable workspace facts. Exclude one-off/transient details and secrets. If no meaningful updates exist, respond exactly: No high-signal memory updates.`;
}

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseBoolean(value) {
  return ["1", "true", "yes", "on"].includes((value ?? "").trim().toLowerCase());
}

function readEnvValue(primary, legacy) {
  return process.env[primary] ?? process.env[legacy];
}

function finiteOr(value, fallback) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function loadState(statePath) {
  const fallback = { version: 1, lastRunAtMs: 0, turnsSinceLastRun: 0, lastTranscriptMtimeMs: null, trialStartedAtMs: null };
  if (!existsSync(statePath)) return fallback;
  try {
    const parsed = JSON.parse(readFileSync(statePath, "utf8"));
    if (parsed.version !== 1) return fallback;
    return {
      version: 1,
      lastRunAtMs: finiteOr(parsed.lastRunAtMs, 0),
      turnsSinceLastRun: Math.max(0, finiteOr(parsed.turnsSinceLastRun, 0)),
      lastTranscriptMtimeMs: finiteOr(parsed.lastTranscriptMtimeMs, null),
      trialStartedAtMs: finiteOr(parsed.trialStartedAtMs, null),
    };
  } catch {
    return fallback;
  }
}

function saveState(statePath, state) {
  mkdirSync(path.dirname(statePath), { recursive: true });
  writeFileSync(statePath, `${JSON.stringify(state, null, 2)}\n`, "utf8");
}

function transcriptMtimeMs(transcriptPath) {
  try {
    return transcriptPath ? statSync(transcriptPath).mtimeMs : null;
  } catch {
    return null;
  }
}

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  return raw ? JSON.parse(raw) : {};
}

async function main() {
  const input = await readStdin();

  // Only evaluate on normal idle turn completion.
  if (input.terminationReason && input.terminationReason !== "NO_TOOL_CALL") {
    console.log("{}");
    return;
  }
  if (input.fullyIdle === false) {
    console.log("{}");
    return;
  }

  const projectDir =
    (Array.isArray(input.workspacePaths) && input.workspacePaths[0]) || input.cwd || "";
  if (!projectDir || (process.env.PLUGIN_ROOT && path.resolve(projectDir) === path.resolve(process.env.PLUGIN_ROOT))) {
    console.log("{}");
    return;
  }
  const dataDir = process.env.PLUGIN_DATA;
  const statePath = dataDir
    ? path.resolve(dataDir, "state", `${projectDir.replace(/[^A-Za-z0-9]/g, "-")}.json`)
    : path.resolve(projectDir, ".agents/hooks/state/continual-learning.json");
  const indexPath = path.resolve(projectDir, ".agents/hooks/state/continual-learning-index.json");
  const state = loadState(statePath);

  // A Stop following a hook-requested continuation is not a new user turn.
  const countedTurn = input.continuationActive !== true;
  const turnsSinceLastRun = state.turnsSinceLastRun + (countedTurn ? 1 : 0);
  const now = Date.now();

  const trialEnabled = parseBoolean(readEnvValue("CONTINUAL_LEARNING_TRIAL_MODE", "CONTINUOUS_LEARNING_TRIAL_MODE"));
  if (trialEnabled && countedTurn && state.trialStartedAtMs === null) state.trialStartedAtMs = now;

  const trialDurationMinutes = parsePositiveInt(
    readEnvValue("CONTINUAL_LEARNING_TRIAL_DURATION_MINUTES", "CONTINUOUS_LEARNING_TRIAL_DURATION_MINUTES"),
    TRIAL_DEFAULT_DURATION_MINUTES,
  );
  const inTrialWindow =
    trialEnabled && state.trialStartedAtMs !== null && now - state.trialStartedAtMs < trialDurationMinutes * 60_000;

  const minTurns = inTrialWindow
    ? parsePositiveInt(readEnvValue("CONTINUAL_LEARNING_TRIAL_MIN_TURNS", "CONTINUOUS_LEARNING_TRIAL_MIN_TURNS"), TRIAL_DEFAULT_MIN_TURNS)
    : parsePositiveInt(readEnvValue("CONTINUAL_LEARNING_MIN_TURNS", "CONTINUOUS_LEARNING_MIN_TURNS"), DEFAULT_MIN_TURNS);
  const minMinutes = inTrialWindow
    ? parsePositiveInt(readEnvValue("CONTINUAL_LEARNING_TRIAL_MIN_MINUTES", "CONTINUOUS_LEARNING_TRIAL_MIN_MINUTES"), TRIAL_DEFAULT_MIN_MINUTES)
    : parsePositiveInt(readEnvValue("CONTINUAL_LEARNING_MIN_MINUTES", "CONTINUOUS_LEARNING_MIN_MINUTES"), DEFAULT_MIN_MINUTES);

  const minutesSinceLastRun = state.lastRunAtMs > 0 ? Math.floor((now - state.lastRunAtMs) / 60_000) : Number.POSITIVE_INFINITY;
  const mtime = transcriptMtimeMs(input.transcriptPath);
  const transcriptAdvanced = mtime !== null && (state.lastTranscriptMtimeMs === null || mtime > state.lastTranscriptMtimeMs);

  if (countedTurn && turnsSinceLastRun >= minTurns && minutesSinceLastRun >= minMinutes && transcriptAdvanced) {
    saveState(statePath, { ...state, lastRunAtMs: now, turnsSinceLastRun: 0, lastTranscriptMtimeMs: mtime });
    console.log(JSON.stringify({ decision: "continue", reason: followupMessage(input.transcriptPath, indexPath) }));
    return;
  }

  saveState(statePath, { ...state, turnsSinceLastRun });
  console.log("{}");
}

main().catch((error) => {
  console.error("[continual-learning-stop] failed", error);
  console.log("{}");
});

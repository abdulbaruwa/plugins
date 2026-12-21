// Shared helpers for Antigravity Advisor hooks.
// State lives in <workspace>/.agents/advisor/:
//   state.json  written by the advisor skill, updated here
//   pending     marker: files were edited since the last consult
//   log.md      consult history appended by the advisor skill

import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

export async function readHookInput() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  return raw ? JSON.parse(raw) : {};
}

export function resolveWorkspace(input) {
  const dir = (Array.isArray(input.workspacePaths) && input.workspacePaths[0]) || input.cwd || "";
  if (!dir) return null;
  if (process.env.PLUGIN_ROOT && path.resolve(dir) === path.resolve(process.env.PLUGIN_ROOT)) return null;
  return dir;
}

export function advisorPaths(input) {
  const root = resolveWorkspace(input);
  if (!root) return null;
  const dir = path.join(root, ".agents", "advisor");
  return {
    root,
    dir,
    stateFile: path.join(dir, "state.json"),
    pendingFile: path.join(dir, "pending"),
    logFile: path.join(dir, "log.md"),
  };
}

export function loadState(stateFile) {
  if (!existsSync(stateFile)) return null;
  try {
    const state = JSON.parse(readFileSync(stateFile, "utf8"));
    return state && state.enabled === true ? state : null;
  } catch {
    return null;
  }
}

export function saveState(stateFile, state) {
  mkdirSync(path.dirname(stateFile), { recursive: true });
  const tmp = `${stateFile}.tmp.${process.pid}.${Date.now()}`;
  writeFileSync(tmp, `${JSON.stringify(state, null, 2)}\n`, "utf8");
  renameSync(tmp, stateFile);
}

// Bind state to the conversation that enabled Advisor mode and keep transcriptPath fresh.
// Returns updated state, or null when the hook belongs to a different conversation.
export function bindConversation(input, paths, state) {
  const convId = typeof input.conversationId === "string" ? input.conversationId : "";
  const bound = typeof state.conversation_id === "string" ? state.conversation_id : "";
  let changed = false;

  if (convId) {
    if (!bound) {
      state.conversation_id = convId;
      rmSync(paths.pendingFile, { force: true });
      changed = true;
    } else if (bound !== convId) {
      return null;
    }
  }

  const transcript = typeof input.transcriptPath === "string" ? input.transcriptPath : "";
  if (transcript && state.transcript_path !== transcript) {
    state.transcript_path = transcript;
    changed = true;
  }

  if (changed) saveState(paths.stateFile, state);
  return state;
}

// Read the last assistant text string from an Antigravity JSONL transcript, best-effort.
export function lastAssistantText(transcriptPath) {
  if (!transcriptPath || !existsSync(transcriptPath)) return "";
  try {
    const lines = readFileSync(transcriptPath, "utf8").split(/\r?\n/);
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i].trim();
      if (!line) continue;
      let entry;
      try {
        entry = JSON.parse(line);
      } catch {
        continue;
      }
      const role = entry?.role ?? entry?.type ?? entry?.author ?? "";
      const text =
        (typeof entry?.response === "string" && entry.response) ||
        (typeof entry?.text === "string" && entry.text) ||
        (typeof entry?.content === "string" && entry.content) ||
        (typeof entry?.plannerResponse?.response === "string" && entry.plannerResponse.response) ||
        "";
      if (text && /assistant|model|planner/i.test(String(role || Object.keys(entry).join(" ")))) {
        return text;
      }
    }
  } catch {
    // ignore unreadable transcript
  }
  return "";
}

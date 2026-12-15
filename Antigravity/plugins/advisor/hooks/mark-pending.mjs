// PostToolUse hook for Advisor (matcher: edit_file|write_file).
// Marks that workspace files changed since the last advisor consult.

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { advisorPaths, bindConversation, loadState, readHookInput } from "./lib.mjs";

async function main() {
  const input = await readHookInput();
  const paths = advisorPaths(input);
  if (!paths) return;
  const state = loadState(paths.stateFile);
  if (!state) return;
  if (!bindConversation(input, paths, state)) return;

  const target = String(input?.toolCall?.args?.Path ?? "");
  const normalized = target.split(path.sep).join("/");
  if (normalized.includes("/.agents/advisor/") || normalized.endsWith("/.agents/advisor")) return;

  mkdirSync(paths.dir, { recursive: true });
  writeFileSync(paths.pendingFile, `${new Date().toISOString()}\n`, "utf8");
}

main()
  .catch(() => {})
  .finally(() => {
    console.log("{}");
  });

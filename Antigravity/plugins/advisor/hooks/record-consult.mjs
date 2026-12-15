// PostToolUse hook for Advisor (matcher: invoke_subagent).
// Clears the pending-edits marker and increments consult counters when advisor-subagent is invoked.

import { rmSync } from "node:fs";
import { advisorPaths, bindConversation, loadState, readHookInput, saveState } from "./lib.mjs";

async function main() {
  const input = await readHookInput();
  const typeName = String(input?.toolCall?.args?.TypeName ?? "");
  if (!typeName.endsWith("advisor-subagent")) return;
  if (input.error) return;

  const paths = advisorPaths(input);
  if (!paths) return;
  const state = loadState(paths.stateFile);
  if (!state) return;
  if (!bindConversation(input, paths, state)) return;

  state.consults = (Number(state.consults) || 0) + 1;
  state.last_consult_at = new Date().toISOString();
  saveState(paths.stateFile, state);
  rmSync(paths.pendingFile, { force: true });
}

main()
  .catch(() => {})
  .finally(() => {
    console.log("{}");
  });

// Stop hook for Advisor.
// If files changed since the last advisor consult and the turn ended normally without one,
// asks Antigravity (once per batch of edits) to run the pre-completion consult.

import { existsSync, rmSync } from "node:fs";
import { advisorPaths, bindConversation, lastAssistantText, loadState, readHookInput, saveState } from "./lib.mjs";

async function main() {
  const input = await readHookInput();
  const paths = advisorPaths(input);
  if (!paths) return console.log("{}");
  const state = loadState(paths.stateFile);
  if (!state) return console.log("{}");
  if (!bindConversation(input, paths, state)) return console.log("{}");

  // Only nudge on normal idle turn completion; never interrupt errors, cancellations, or active subagents.
  if (input.terminationReason && input.terminationReason !== "NO_TOOL_CALL") return console.log("{}");
  if (input.fullyIdle === false) return console.log("{}");

  // Never nudge twice in a row.
  if (input.continuationActive === true) {
    if (state.nudged_at && state.last_consult_at && state.last_consult_at >= state.nudged_at) {
      rmSync(paths.pendingFile, { force: true });
    }
    return console.log("{}");
  }

  if (state.nudge === false) return console.log("{}");
  if (!existsSync(paths.pendingFile)) return console.log("{}");

  // If the assistant stopped to ask the user a question, leave pending armed and stay quiet.
  const reply = lastAssistantText(input.transcriptPath || state.transcript_path);
  const lastLine = reply
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .at(-1) ?? "";
  if (/[?？][^.!。]*$/.test(lastLine)) return console.log("{}");

  rmSync(paths.pendingFile, { force: true });
  state.nudged_at = new Date().toISOString();
  saveState(paths.stateFile, state);

  const model = state.model || "pro";
  const reason = `[Advisor] Files changed since the last advisor consult and the turn ended without one. If this work is done, or you were about to declare it done, run the pre-completion consult now per the advisor skill: build the briefing, invoke \`advisor-subagent\` via \`invoke_subagent\` (Model: "${model}"), wait for its reply, act on the verdict, append the consult to \`.agents/advisor/log.md\`, and report it in one line. If the change was trivial, or you are waiting on the user, say so in one line and stop.`;

  console.log(JSON.stringify({ decision: "continue", reason }));
}

main().catch(() => {
  console.log("{}");
});

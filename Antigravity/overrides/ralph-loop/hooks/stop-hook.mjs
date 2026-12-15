// Antigravity Stop hook for Ralph Loop.
// Reads .agents/ralph/scratchpad.md, checks whether the completion promise appeared
// in the conversation transcript or whether max_iterations was reached, and returns
// {"decision": "continue", "reason": "..."} to run the next iteration or {} to stop.

import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  return raw ? JSON.parse(raw) : {};
}

function parseScratchpad(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
  if (!match) return null;
  const fm = match[1];
  const prompt = text.slice(match[0].length).trim();
  const get = (key) => {
    const m = fm.match(new RegExp(`^${key}:\\s*(.*)$`, "m"));
    if (!m) return "";
    return m[1].trim().replace(/^["'](.*)["']$/, "$1");
  };
  const iteration = Number.parseInt(get("iteration"), 10);
  const maxIterations = Number.parseInt(get("max_iterations"), 10);
  const rawPromise = get("completion_promise");
  const completionPromise = !rawPromise || rawPromise === "null" ? null : rawPromise;
  return { fm, prompt, iteration, maxIterations, completionPromise };
}

function normalizeWhitespace(s) {
  return s.replace(/\s+/g, " ").trim();
}

// Inspect the conversation transcript for a matching <promise>TEXT</promise> emitted
// in an assistant response (ignoring the scratchpad setup prompt itself).
function transcriptHasPromise(transcriptPath, expected) {
  if (!expected || !transcriptPath || !existsSync(transcriptPath)) return false;
  const target = normalizeWhitespace(expected);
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
      if (!/assistant|model|planner/i.test(String(role || Object.keys(entry).join(" ")))) continue;
      const texts = [
        entry?.response,
        entry?.text,
        entry?.content,
        entry?.plannerResponse?.response,
      ].filter((t) => typeof t === "string" && t.includes("<promise>"));
      for (const text of texts) {
        for (const m of text.matchAll(/<promise>([\s\S]*?)<\/promise>/g)) {
          if (normalizeWhitespace(m[1]) === target) return true;
        }
      }
    }
  } catch {
    return false;
  }
  return false;
}

function cleanup(stateFile, doneFlag) {
  rmSync(stateFile, { force: true });
  rmSync(doneFlag, { force: true });
}

async function main() {
  const input = await readStdin();
  const projectDir =
    (Array.isArray(input.workspacePaths) && input.workspacePaths[0]) || input.cwd || "";
  if (!projectDir || (process.env.PLUGIN_ROOT && path.resolve(projectDir) === path.resolve(process.env.PLUGIN_ROOT))) {
    return console.log("{}");
  }
  const ralphDir = path.join(projectDir, ".agents", "ralph");
  const stateFile = path.join(ralphDir, "scratchpad.md");
  const doneFlag = path.join(ralphDir, "done");

  if (!existsSync(stateFile)) return console.log("{}");

  // Respect user cancellation, errors, and hard executor limits.
  if (input.terminationReason && input.terminationReason !== "NO_TOOL_CALL") {
    return console.log("{}");
  }

  const raw = readFileSync(stateFile, "utf8");
  const parsed = parseScratchpad(raw);
  if (!parsed || !Number.isFinite(parsed.iteration) || !Number.isFinite(parsed.maxIterations) || !parsed.prompt) {
    cleanup(stateFile, doneFlag);
    return console.log("{}");
  }

  if (existsSync(doneFlag) || transcriptHasPromise(input.transcriptPath, parsed.completionPromise)) {
    cleanup(stateFile, doneFlag);
    return console.log("{}");
  }

  if (parsed.maxIterations > 0 && parsed.iteration >= parsed.maxIterations) {
    cleanup(stateFile, doneFlag);
    return console.log("{}");
  }

  const nextIteration = parsed.iteration + 1;
  const updated = raw.replace(/^iteration:\s*\d+/m, `iteration: ${nextIteration}`);
  const tmp = `${stateFile}.tmp.${process.pid}`;
  writeFileSync(tmp, updated, "utf8");
  renameSync(tmp, stateFile);

  const header = parsed.completionPromise
    ? `[Ralph loop iteration ${nextIteration}. To complete: output <promise>${parsed.completionPromise}</promise> ONLY when genuinely true.]`
    : `[Ralph loop iteration ${nextIteration}.]`;

  const reason = `${header}\n\n${parsed.prompt}`;
  console.log(JSON.stringify({ decision: "continue", reason }));
}

main().catch(() => {
  console.log("{}");
});

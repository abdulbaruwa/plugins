import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const agyRoot = path.resolve(scriptsDir, "..");
const pluginsDir = path.join(agyRoot, "plugins");

function runNodeHook(scriptPath, stdinObj, envExtra = {}) {
  const res = spawnSync(process.execPath, [scriptPath], {
    input: JSON.stringify(stdinObj),
    encoding: "utf8",
    env: { ...process.env, ...envExtra },
  });
  assert.equal(res.status, 0, `hook exited ${res.status}: ${res.stderr}`);
  return JSON.parse(res.stdout.trim());
}

test("build.mjs --validate and --check pass cleanly", () => {
  const val = execFileSync(process.execPath, [path.join(scriptsDir, "build.mjs"), "--validate"], { encoding: "utf8" });
  assert.match(val, /Antigravity validation passed: 17 plugins/);
  const chk = execFileSync(process.execPath, [path.join(scriptsDir, "build.mjs"), "--check"], { encoding: "utf8" });
  assert.match(chk, /Antigravity port is up to date/);
});

test("cursor-team-kit and create-plugin ship native rules/AGENTS.md", () => {
  for (const name of ["cursor-team-kit", "create-plugin"]) {
    const rulesFile = path.join(pluginsDir, name, "rules", "AGENTS.md");
    assert.ok(fs.existsSync(rulesFile), `${name} should have rules/AGENTS.md`);
    const content = fs.readFileSync(rulesFile, "utf8");
    assert.ok(!content.startsWith("---"), `${name}/rules/AGENTS.md must not have YAML frontmatter`);
    assert.ok(Buffer.byteLength(content, "utf8") <= 24_000, `${name}/rules/AGENTS.md must be <= 24KB`);
  }
});

test("advisor hooks enforce edit tracking, consult recording, and Stop nudge contract", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "agy-advisor-"));
  try {
    const advDir = path.join(tmp, ".agents", "advisor");
    fs.mkdirSync(advDir, { recursive: true });
    const stateFile = path.join(advDir, "state.json");
    const pendingFile = path.join(advDir, "pending");
    const transcriptFile = path.join(tmp, "transcript.jsonl");
    fs.writeFileSync(transcriptFile, `${JSON.stringify({ role: "assistant", response: "Finished implementing the change." })}\n`);
    fs.writeFileSync(
      stateFile,
      JSON.stringify({
        enabled: true,
        model: "pro",
        nudge: true,
        advisor_conversation_id: null,
        conversation_id: null,
        transcript_path: null,
        consults: 0,
        last_consult_at: null,
      }),
    );

    const markScript = path.join(pluginsDir, "advisor", "hooks", "mark-pending.mjs");
    const recordScript = path.join(pluginsDir, "advisor", "hooks", "record-consult.mjs");
    const stopScript = path.join(pluginsDir, "advisor", "hooks", "stop-hook.mjs");

    // 1. Editing plugin's own state file must NOT mark pending
    assert.deepEqual(
      runNodeHook(markScript, {
        conversationId: "conv-1",
        workspacePaths: [tmp],
        transcriptPath: transcriptFile,
        toolCall: { name: "write_file", args: { Path: stateFile } },
      }),
      {},
    );
    assert.ok(!fs.existsSync(pendingFile));

    // 2. Editing a workspace source file binds conv-1 and marks pending
    assert.deepEqual(
      runNodeHook(markScript, {
        conversationId: "conv-1",
        workspacePaths: [tmp],
        transcriptPath: transcriptFile,
        toolCall: { name: "edit_file", args: { Path: path.join(tmp, "src", "app.ts") } },
      }),
      {},
    );
    assert.ok(fs.existsSync(pendingFile));

    // 3. Stop hook stays silent when user canceled or when continuationActive is true
    assert.deepEqual(
      runNodeHook(stopScript, {
        conversationId: "conv-1",
        workspacePaths: [tmp],
        transcriptPath: transcriptFile,
        terminationReason: "USER_CANCELED",
        fullyIdle: true,
        continuationActive: false,
      }),
      {},
    );
    assert.ok(fs.existsSync(pendingFile));

    // 4. Normal idle Stop nudges with decision: "continue" and clears pending
    const nudge = runNodeHook(stopScript, {
      conversationId: "conv-1",
      workspacePaths: [tmp],
      transcriptPath: transcriptFile,
      terminationReason: "NO_TOOL_CALL",
      fullyIdle: true,
      continuationActive: false,
    });
    assert.equal(nudge.decision, "continue");
    assert.match(nudge.reason, /advisor-subagent/);
    assert.ok(!fs.existsSync(pendingFile));

    // 5. Re-mark pending, then invoke advisor-subagent -> increments consults & clears pending
    fs.writeFileSync(pendingFile, "1\n");
    assert.deepEqual(
      runNodeHook(recordScript, {
        conversationId: "conv-1",
        workspacePaths: [tmp],
        transcriptPath: transcriptFile,
        toolCall: { name: "invoke_subagent", args: { TypeName: "advisor-subagent" } },
      }),
      {},
    );
    assert.ok(!fs.existsSync(pendingFile));
    const state = JSON.parse(fs.readFileSync(stateFile, "utf8"));
    assert.equal(state.consults, 1);
    assert.ok(state.last_consult_at);

    // 6. Assistant asking a question suppresses nudge and keeps pending armed
    fs.writeFileSync(pendingFile, "1\n");
    fs.appendFileSync(transcriptFile, `${JSON.stringify({ role: "assistant", response: "Should I proceed with migration?" })}\n`);
    assert.deepEqual(
      runNodeHook(stopScript, {
        conversationId: "conv-1",
        workspacePaths: [tmp],
        transcriptPath: transcriptFile,
        terminationReason: "NO_TOOL_CALL",
        fullyIdle: true,
        continuationActive: false,
      }),
      {},
    );
    assert.ok(fs.existsSync(pendingFile));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("ralph-loop Stop hook iterates, detects completion promise in transcript, and respects caps", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "agy-ralph-"));
  try {
    const ralphDir = path.join(tmp, ".agents", "ralph");
    fs.mkdirSync(ralphDir, { recursive: true });
    const stateFile = path.join(ralphDir, "scratchpad.md");
    const transcriptFile = path.join(tmp, "transcript.jsonl");
    const stopScript = path.join(pluginsDir, "ralph-loop", "hooks", "stop-hook.mjs");

    fs.writeFileSync(
      stateFile,
      `---\niteration: 1\nmax_iterations: 3\ncompletion_promise: "ALL GREEN"\n---\n\nFix the failing test suite.\n`,
    );
    fs.writeFileSync(transcriptFile, `${JSON.stringify({ role: "assistant", response: "Still working on tests." })}\n`);

    // 1. User cancellation does not loop
    assert.deepEqual(
      runNodeHook(stopScript, {
        workspacePaths: [tmp],
        transcriptPath: transcriptFile,
        terminationReason: "USER_CANCELED",
      }),
      {},
    );

    // 2. Normal completion continues to iteration 2
    const iter2 = runNodeHook(stopScript, {
      workspacePaths: [tmp],
      transcriptPath: transcriptFile,
      terminationReason: "NO_TOOL_CALL",
    });
    assert.equal(iter2.decision, "continue");
    assert.match(iter2.reason, /\[Ralph loop iteration 2\./);
    assert.match(iter2.reason, /Fix the failing test suite\./);

    // 3. Matching <promise> in transcript ends loop and cleans up state file
    fs.appendFileSync(transcriptFile, `${JSON.stringify({ role: "assistant", response: "Done! <promise>ALL GREEN</promise>" })}\n`);
    const done = runNodeHook(stopScript, {
      workspacePaths: [tmp],
      transcriptPath: transcriptFile,
      terminationReason: "NO_TOOL_CALL",
    });
    assert.deepEqual(done, {});
    assert.ok(!fs.existsSync(stateFile));

    // 4. Reaching max_iterations stops cleanly
    fs.writeFileSync(stateFile, `---\niteration: 3\nmax_iterations: 3\ncompletion_promise: null\n---\n\nLoop task.\n`);
    const capped = runNodeHook(stopScript, {
      workspacePaths: [tmp],
      transcriptPath: transcriptFile,
      terminationReason: "NO_TOOL_CALL",
    });
    assert.deepEqual(capped, {});
    assert.ok(!fs.existsSync(stateFile));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("continual-learning Stop hook triggers after turn threshold with PLUGIN_DATA state", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "agy-cl-"));
  const dataDir = path.join(tmp, "plugin-data");
  try {
    const transcriptFile = path.join(tmp, "transcript.jsonl");
    fs.writeFileSync(transcriptFile, `${JSON.stringify({ role: "user", text: "Always run npm test." })}\n`);
    const stopScript = path.join(pluginsDir, "continual-learning", "hooks", "continual-learning-stop.mjs");

    // Turn 1 of 2 -> does not trigger yet
    const t1 = runNodeHook(
      stopScript,
      {
        workspacePaths: [tmp],
        transcriptPath: transcriptFile,
        terminationReason: "NO_TOOL_CALL",
        fullyIdle: true,
        continuationActive: false,
      },
      { PLUGIN_DATA: dataDir, CONTINUAL_LEARNING_MIN_TURNS: "2", CONTINUAL_LEARNING_MIN_MINUTES: "1" },
    );
    assert.deepEqual(t1, {});

    // Continuation turn does not increment counter
    const cont = runNodeHook(
      stopScript,
      {
        workspacePaths: [tmp],
        transcriptPath: transcriptFile,
        terminationReason: "NO_TOOL_CALL",
        fullyIdle: true,
        continuationActive: true,
      },
      { PLUGIN_DATA: dataDir, CONTINUAL_LEARNING_MIN_TURNS: "2", CONTINUAL_LEARNING_MIN_MINUTES: "1" },
    );
    assert.deepEqual(cont, {});

    // Turn 2 of 2 -> triggers decision: "continue"
    const t2 = runNodeHook(
      stopScript,
      {
        workspacePaths: [tmp],
        transcriptPath: transcriptFile,
        terminationReason: "NO_TOOL_CALL",
        fullyIdle: true,
        continuationActive: false,
      },
      { PLUGIN_DATA: dataDir, CONTINUAL_LEARNING_MIN_TURNS: "2", CONTINUAL_LEARNING_MIN_MINUTES: "1" },
    );
    assert.equal(t2.decision, "continue");
    assert.match(t2.reason, /agents-memory-updater/);
    assert.match(t2.reason, /invoke_subagent/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("pr-review-canvas assemble.py builds an isolated self-contained HTML walkthrough", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "agy-pr-"));
  try {
    const assemble = path.join(pluginsDir, "pr-review-canvas", "skills", "pr-review-canvas", "assemble.py");
    const created = JSON.parse(
      execFileSync("python3", [assemble, "new", "--repo", "acme/demo", "--pr", "42", "--parent", tmp], { encoding: "utf8" }),
    );
    fs.writeFileSync(path.join(created.run_dir, "patches.json"), JSON.stringify({ "src/a.ts": "@@ -1 +1 @@\n-old\n+new\n" }));
    fs.writeFileSync(path.join(created.run_dir, "body.html"), '<section data-diff="src/a.ts"></section>');
    const { path: outPath } = JSON.parse(
      execFileSync(
        "python3",
        [assemble, "assemble", "--run-dir", created.run_dir, "--repo", "acme/demo", "--pr", "42", "--run-id", created.run_id],
        { encoding: "utf8" },
      ),
    );
    const html = fs.readFileSync(outPath, "utf8");
    assert.match(html, /src\/a\.ts/);
    assert.ok(!html.includes("__PR_DIFFS_PLACEHOLDER__"));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

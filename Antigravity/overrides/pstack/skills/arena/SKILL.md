---
name: arena
description: "Compare independent candidate approaches against a concrete rubric, select a base, and verify a synthesis."
---

# Arena

Read `../../docs/harness/antigravity.md` for native Antigravity tools (`invoke_subagent`, `Workspace: "share"` / `"branch"`), model tiers, and ownership. Call `update_steps` covering Frame, Fan out, Cross-judge, Pick, Graft, and Verify.

## Phase A: Frame

1. State the artifact every candidate must produce and the user's constraints.
2. Define three to six observable scoring criteria. The rubric is for judging in Phase C/D; candidates receive the same task without the rubric.
3. Pick runners from the configured `arena runners` role in `~/.gemini/config/rules/pstack-models.md`, or the defaults of `pro` and `inherit`. Use only supported `invoke_subagent` `Model` tiers (`inherit`, `pro`, `flash`, `flash_lite`). Keep the configured seat count; if a tier is unavailable, fall back to `inherit` and disclose why. Never invent model IDs.
4. Give each candidate its own output location (`Workspace: "share"` or `"branch"`, or distinct subdirectories under `<artifactDir>/scratch/`). Each standalone brief includes the same task, source grounding, absolute required skill paths, allowed/prohibited paths and actions, expected artifact, and acceptance evidence.

## Phase B: Fan out

Launch candidates in parallel using `invoke_subagent` (with isolated workspaces) and wait reactively for their notifications — never poll. Bound concurrency to this machine's resources. Candidates see the task and grounding, not the scoring rubric, other candidates, or competing identities. Ask each for its artifact and a short rationale naming alternatives considered and rejected. If a candidate produces no artifact, proceed with the remaining candidates and report the dropout.

## Phase C: Cross-judge

Wait until all candidates finish writing. Antigravity's `invoke_subagent` tiers (`pro`, `inherit`, `flash`, `flash_lite`) select within the same model family unless a genuinely different vendor model is explicitly available. Do not present a different tier as cross-vendor family diversity; if no different-vendor judge is available, disclose that limit transparently (you may still run an independent read-only `research` or `self` judge with neutral path labels, noting it is same-family, or skip Phase C).

Any judge is strictly read-only. Its brief contains the rubric and completed artifacts identified only by neutral path labels, without candidate identities or rationales. It runs after all candidates finish.

## Phase D: Pick a base

Read every completed artifact end to end and score each criterion against actual evidence. Compare with the judge (if one ran). Prefer a base a maintainer can extend safely, with a smaller coherent API when otherwise tied.

## Phase E: Graft

Review losing candidates for useful elements and integrate them coherently into the selected base. Do not paste incompatible designs together. Record convergence; if candidates diverged due to ambiguity, reframe before combining.

## Phase F: Verify

Verify the synthesized artifact against the task's acceptance checks. CI or a typecheck alone does not establish behavior. Respect existing approval and shipping gates.

## Outputs

Report the selected base, rubric scores, judge result or explicit same-family disclosure, grafts and rejected alternatives, convergence or dropped candidates, and concrete verification evidence.

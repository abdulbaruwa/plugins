---
name: swarm
description: "Fan out N parallel workers, drain them, and return one report. Use for /swarm, 'swarm this', or parallel coverage, races, gauntlets, and exploration."
---

# Swarm

## Start

Open a todolist with one entry per phase before launching anything.

1. Frame
2. Fan out
3. Aggregate
4. Report

## Phase A: Frame

1. State the done predicate and the artifact or report the swarm must return.
2. Choose the shape. Partition into slices, race N workers on identical briefs, or mix both. For a race or mixed shape, declare `first pass`, `rank all`, or `best-of` before spawning.
3. Pick the worker `Model` tier from the `swarm workers` line in `~/.gemini/config/rules/pstack-models.md` (default `inherit`). Accepted `invoke_subagent` values are `inherit`, `pro`, `flash`, and `flash_lite`. For large fan-outs where orchestration is programmatic, consider Antigravity's `run_workflow` tool (read the built-in `run-workflow` skill first); do not call the native `swarm` tool unless the user explicitly invoked `/swarm`.
4. Give each worker its own writable output when it writes. When workers verify or measure commits, each brief names the exact SHAs. A measurement brief also names the method (sample count, what one sample is, order). The worker records both in its result.

## Phase B: Fan out

Spawn all N workers in one message with `TypeName: self`, `Workspace: "share"`, `run_in_background: true`, and the step 3 model, left unset for `auto` or `inherit-parent`. Use `Workspace: "inherit"` only when the worker must share the parent checkout.

A `Workspace: "share"` or `"branch"` copy starts from the current repository state, so a worker that must start from another pushed branch runs `git fetch origin <branch> && git checkout <branch>` first.

Every brief stands alone. Include the goal, scope, exact slice or race arm, how to verify, and what to report. Reports use `PASS`, `ISSUES`, or `BLOCKED` with evidence. A worker that can prove a defect reports `ISSUES` and lists every issue it can prove, not only the first.

If a worker drops out, proceed with N-1 and note it.

## Phase C: Aggregate

Read the terminal results. Drop a result that does not record the SHAs and method its brief names, and respawn that worker once. After a second miss, record a gap. A gap does not count as a pass. For coverage, every required slice needs a result. For a race, apply the selection rule declared up front. Use first pass, rank all, or best-of. Do not paste raw worker dumps.

## Phase D: Report

Return one consolidated in-chat report with a result table, issue one-liners, gaps or dropouts, and the race rule when used.

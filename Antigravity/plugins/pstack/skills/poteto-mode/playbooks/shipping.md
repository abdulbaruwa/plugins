### Shipping

**You own what lands. Verify each PR independently, land only the verified run from the root, then keep your hands off the queue.**

This is the half after `playbooks/babysit.md`.

1. **Resolve the forge, then verify every PR independently.** GitHub CLI (`gh`) is the default. If `command -v origin` succeeds and Origin can resolve the repository, use `origin pr ...` for PR view, watch, edit, and merge operations. Otherwise stay on `gh` and record the fallback. Never require Graphite (`gt`). Spawn one subagent per PR via `invoke_subagent` in an isolated workspace (`Workspace: "share"`), each exercising the real surface with the matching control skill (`control-ui` or `control-cli`) against parent versus head. Each returns `PASS`, `PASS+NOTES`, or `FAIL`. Safe means a verdict from an agent that did not write the code. CI green is not a verdict, and an approving bot review is not a verdict.
2. **Land only the contiguous verified run rooted at the bottom.** Walk up from the lowest unmerged PR and stop at the first one without a passing verdict (`PASS` or `PASS+NOTES`). A verified PR above an unverified one is not landable. Report the ceiling PR number and what breaks the chain.
3. **Re-check that each verdict still describes the patch.** Record the verdict head SHA, base SHA, and stable `git patch-id` of that PR's base-to-head diff. Before landing a PR, compare the recorded patch-id with its current base-to-head patch-id. Re-verify when the patch changed; when it did not, keep the code verdict and re-run mergeability and CI at the current head.
4. **Prepare only the bottom PR.** Fetch current trunk. Rebase the lowest verified branch onto the exact trunk tip when needed, push it, and retarget only that PR to trunk with `origin pr edit <pr> --base <trunk>` or `gh pr edit <pr> --base <trunk>`. Re-run step 3 after the push. Do not retarget, arm, or merge descendants yet.
5. **Land one PR at a time.** If the bottom PR is mergeable now, squash it with `origin pr merge <pr> --squash` or `gh pr merge <pr> --squash`. If requirements are still running and the user explicitly asked for merge-when-ready, arm only that PR with `--auto`. Wait for that PR to merge before preparing the next one.
6. **Do not read GitHub `autoMergeRequest` as stack readiness.** Confirm the active forge's state for the current bottom PR, and say state is unknown if the forge cannot report it.
7. **Recompute after every merge.** Fetch trunk, confirm the merged SHA is present, drop the merged PR from the frozen bottom-to-top list, and inspect the new bottom PR's base, head, checks, and patch-id. Repeat steps 3–6 for that one PR.
8. **Watch the current frontier until it merges or fails.** Run `gh pr checks --watch` or `scripts/watch-pr/watch-pr --queued-stack --stack-prs <bottom>` as a backgrounded command (`run_command` with `NotificationTimeoutSeconds`) or use `schedule` for periodic checks rather than tight polling loops. Poll `gh pr view <pr> --json state,mergedAt,mergeStateStatus,statusCheckRollup,autoMergeRequest` on wakeup and wait for `mergedAt` / `state == MERGED`.
9. **Stop at the ceiling.** Report what landed, the next unverified PR, and what verifying it requires.

**Reply:** the verified run and its ceiling, each PR's verdict and verifier, what was armed and confirmed, what landed, and what the next gap needs.

## Native ownership and landing guards

One designated topology writer owns rebases, retargets, and landing; workers only author their own branch fixes. Preserve independent verdicts, patch identity, first-bottom trunk preparation, current-head checks, and explicit user authority for auto-merge or force-with-lease. Confirm both the forge's merged state and intended trunk base before advancing. These rules grant no extra publication or merge authority.

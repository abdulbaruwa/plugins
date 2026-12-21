### Orchestrate

Read `../../../docs/harness/antigravity.md`. Coordinate a standing program with independently owned units; one task driven to a completion condition belongs in Autonomous run. The coordinator assigns work and verifies outputs; branch owners implement code. Use Antigravity's `invoke_subagent` (with `Workspace: "share"` or `"branch"`) and `send_message` continuations — or `run_workflow` for programmatic fan-out — only when authorized; do not require Cursor cloud arguments or a removed CLI.

Keep a durable tracker at an agreed path (or `<artifactDir>/scratch/`) recording goals, units, dependencies, owners, branch/PR links, exact heads, evidence, verdicts, and next actions. A tracker does not create background execution; timed follow-ups require explicit `schedule` usage.

Each worker receives a standalone brief: intent, allowed and prohibited paths/actions, dependencies and their actual reports, acceptance commands, and expected evidence. Use isolated workspaces for independent writes and bound concurrency to this machine's CPU and ports. Start with one representative unit before expanding. Wait reactively on completion notifications instead of polling.

Give each PR one designated branch owner; the coordinator never authors its fixes. Dependent PR topology changes have one designated writer. Read actual diffs and artifacts, not only summaries. CI is evidence, not a verdict; behavioral changes need live proof. Each PR requires an independent verifier at its current head and the shipping playbook's gates. Disclose when verifiers share the same model family.

Return scope drift to its owner. Retry stalled or failed units by cause with a narrower brief or replacement subagent; after two unsuccessful retries, replan. Account for every subagent as completed, replaced, or absorbed. Bring the user only decisions and blockers needing their input. Landing follows explicit merge authority and shipping gates.

Finish with progress against the goal, every PR's live state/head/verdict and evidence links, dropped work and reasons, and outstanding user decisions.

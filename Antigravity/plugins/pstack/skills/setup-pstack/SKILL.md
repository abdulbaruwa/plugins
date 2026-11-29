---
name: setup-pstack
description: Configure which Antigravity subagent model tiers pstack uses per role. Writes a user-level rule at ~/.gemini/config/rules/pstack-models.md that overrides the skill defaults. Use when asked to set up pstack, configure pstack models, or change pstack's tier budget.
---

# Setup pstack

Write `~/.gemini/config/rules/pstack-models.md`, a global Antigravity rule that sets pstack's `invoke_subagent` `Model` tier per role.

## Steps

### 1. Know the available Antigravity subagent tiers

Antigravity's `invoke_subagent` tool accepts four values for `Model`:
- `inherit` — run on the parent conversation's model (default)
- `pro` — largest reasoning tier for complex work, judgment, and prose
- `flash` — lighter, faster tier for straightforward or high-throughput tasks
- `flash_lite` — lightest, fastest tier for trivial or high-volume mechanical tasks

Those four values are the only ones to write. Never write vendor-specific model IDs, effort suffixes, or another client's slugs.

### 2. Load current state

The default role-to-tier mapping is shown in Step 5 below. If `~/.gemini/config/rules/pstack-models.md` already exists, read it and treat its `# budget` line and role lines as the current choices. Preserve unrecognized legacy role lines rather than silently deleting them.

### 3. Budget, map, and confirm

**(a) Ask for a budget.** Use `ask_question` with these four options (put `(Recommended)` on `large` if no rule exists yet, or note the current budget):

- `(Recommended) large — pro for judgment/prose, inherit for code/workers`
- `unlimited — pro across code, judgment, and prose`
- `medium — inherit for code/judgment, flash for workers`
- `small — flash for code/judgment, flash_lite for workers`

**(b) Apply it.**

| Budget | Code roles | Judgment & prose roles | Panels (seats) | Swarm workers |
| --- | --- | --- | --- | --- |
| `unlimited` | `pro` | `pro` | `pro, inherit` | `inherit` |
| `large` | `inherit` | `pro` | `pro, inherit` | `inherit` |
| `medium` | `inherit` | `inherit` | `inherit, flash` | `flash` |
| `small` | `flash` | `inherit` | `inherit, flash` | `flash_lite` |

Code roles are `feature, refactoring`, `bug-fix`, `perf-issue`, `hillclimb`, and `reflect tooling`. Judgment and prose roles are `judgment and prose`, `hardest tasks`, and `reflect judgment, divergent, synthesizer`. Panels are `arena runners`, `arena cross-judge pool`, `architect runners`, and `interrogate reviewers`.

On a re-run, keep any role whose current value differs from what the old `# budget` gave it (hand-set), and update the remaining roles to the new budget.

**(c) Show the roles and confirm.** Present every role with its tier and ask whether to accept as-is or adjust specific roles. For panel roles, the list length determines fan-out count. Note that Antigravity's `Model` tiers (`pro`, `inherit`, `flash`, `flash_lite`) belong to the same model family unless the user explicitly configures cross-vendor review; Arena discloses that limit rather than claiming family diversity.

### 4. Validate

Every value must be `inherit`, `pro`, `flash`, or `flash_lite`. Map any informal phrasing to the closest tier and confirm.

### 5. Write the rule

Write `~/.gemini/config/rules/pstack-models.md` with `trigger: always_on` frontmatter so Antigravity loads it globally:

```markdown
---
trigger: always_on
---

# pstack model configuration (overrides skill defaults). One line per role.
# Accepted Antigravity invoke_subagent Model tiers: inherit, pro, flash, flash_lite.
# budget: large
feature, refactoring: inherit
bug-fix: inherit
perf-issue: inherit
hillclimb: inherit
judgment and prose: pro
hardest tasks: pro
reflect tooling: inherit
reflect judgment, divergent, synthesizer: pro
arena runners: pro, inherit
arena cross-judge pool: pro
swarm workers: inherit
architect runners: pro, inherit
interrogate reviewers: pro, inherit
```

### 6. Confirm

Tell the user `~/.gemini/config/rules/pstack-models.md` was written and takes effect in new conversations. Re-running `setup-pstack` updates it.

### 7. Offer a verification skill (optional)

Check whether the project has a `verify-*` skill under `.agents/skills/` (or `.cursor/skills/`). If not, offer once to create a project-local verification skill using `../create-verification-skill/SKILL.md`. On no, move on without pushing.

### 8. Offer a formal verification skill (optional)

If the project has no formal verification skill (model checker, proof, or code-level verifier), offer once to create one using `../create-formal-verification-skill/SKILL.md`. On decline, move on without pushing.

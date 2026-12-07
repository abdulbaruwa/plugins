---
name: poteto-help
description: "Explain the packaged pstack Codex skills, principles, invocation, and supported workflow limits."
---

# Pstack help

Read ../poteto-mode/SKILL.md and ../../references/codex-runtime.md. Explain the requested workflow by reading its bundled skill first. Invoke a skill with $skill-name. Principles and verification methods carry over; Cursor Custom Modes, cloud Task arguments, automatic rules, Grok webhook routines, and stop hooks do not. Delegate only with tools and authorization available in the current session. Default to inherited models. Distinguish a task in this chat from a separately requested goal or automation. Keep the answer short and link the actual local skill or the official Codex documentation.

For a catch-up on changes since the user's last message, read [ketchup](../ketchup/SKILL.md). It uses a few plain sentences and small visuals, with enough context for each decision the user owns.

Use [sharpen](../sharpen/SKILL.md) to improve the framing before work. Use [create-formal-verification-skill](../create-formal-verification-skill/SKILL.md) to create a code-linked formal check or clearly labeled generated-input fallback; use [maintain-formal-verification-skill](../maintain-formal-verification-skill/SKILL.md) to reconcile its model, bounds, and sync checkpoint after code changes. A model or bounded pass does not establish whole-system correctness.

Use `$statechart` for TLA+ state transitions/counterexamples or Lean 4 lemma and proof charts with visible trust gaps, `$ketchup-video` for an evidence-based visual update, and `$sharpen` to rewrite a task without executing it.

Use [reframe](../reframe/SKILL.md) only on explicit request to compare possible problem framings, learn verified expert terms and rewrite a description. It stops before implementation.

Use [no-prose](../no-prose/SKILL.md) only on explicit request to audit agent-facing text. Audit-only requests stay read-only; authorized pruning requires real enforcement or the pre-registered blinded evidence. Preserve operational and security guardrails and installed caches. The native [Eval playbook](../poteto-mode/playbooks/eval.md) covers paired controls, negative controls, ablations, repeated trials, contamination checks and honest inconclusive outcomes.

---
name: architect
description: "Sketch types, signatures, and module structure before code, then stay in the loop while implementation fills in. Use when asked to architect or design non-trivial work where jumping straight to code would lock in the wrong shape."
---

# Architect

Read `../../docs/harness/antigravity.md`. Honor design-only scope and requested checkpoints; stop before implementation when requested. Use the native Arena Phase A contract for authorized large or contested designs, honoring configured Antigravity tiers (`~/.gemini/config/rules/pstack-models.md`). Optional reference aids remain under `references/`; they do not mandate a panel.

Before writing code, trace every system the change touches, then sketch two different shapes for it (types, signatures, module boundaries) and pick the one where each piece of state has one owner, each task has one way to do it, and callers need to know least. Redesign instead of patching if workarounds repeat.

For a large or contested design, read and run `../arena/SKILL.md` instead of sketching alone.

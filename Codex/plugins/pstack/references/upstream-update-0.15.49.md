# PStack 0.15.49 reconciliation

Reviewed upstream is `4d5593ed7f5d978ab643800443aad3d8c131d289`, following `b7b93c36be9bcc36a74db438e0fd385d660bc559`. The normal local source merge `e391b6526a313712764c1b4a047585f4d02572bb` retains `process.exitCode` output draining and deterministic cancellation regressions. The reviewed local-source checkpoint `7150898d3b0c2e625adb6152d83c7d2b17031853` also canonicalizes the macOS symlink test directory and bounds Lean child-reaping checks, matching the existing TLA+ cleanup contract. Runtime cleanup and compiler semantics are unchanged. This package is `0.15.49-codex.1`.

The complete package-local Lean compiler, extractor, corpus and tests extend the existing TLA+ compiler. Native instructions require an owned package copy/worktree and explicit fresh output outside the checkout. `lake setup-file` writes package state, and elaboration executes trusted project code. External output alone is not execution isolation. Preserve the Lean v4.34.1 pin and verify matching Lean/Lake binaries. Automatic pinned downloads support macOS/Linux; Windows Lean runtime acceptance is unverified.

Keep axiom/native-computation/sorry/error warnings visible, preserve full audit evidence beyond chart budgets, and distinguish selected-theorem success from a full-file or package build. Replay/custom-extractor tests do not establish fresh Lean elaboration. Standalone build and axiom gates remain necessary.

Only PStack source and its mirrored upstream harness changed. No catalog or provider changes apply. All 52 Claude watched-source digests remain unchanged; no override lock advancement is needed. Claude is regenerated through its native configuration with hooks, models, routing, explicit invocation and shipping gates retained. The previous reconciliation notes remain applicable.

Current local compiler, regression and strict package-validation results, independent review and exact-head CI evidence are recorded in PR #9. These checks do not install plugins, authenticate providers or prove actual agent decisions or connected acceptance.

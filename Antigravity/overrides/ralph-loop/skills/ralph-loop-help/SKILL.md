---
name: ralph-loop-help
description: Explain the Ralph Loop plugin, how it works, and available skills. Use when the user asks for help with ralph loop, wants to understand the technique, or needs usage examples.
---

# Ralph Loop Help

## Trigger

The user asks what Ralph Loop is, how it works, or needs usage guidance.

## What to Explain

### What is Ralph Loop?

Ralph Loop implements the Ralph Wiggum technique — an iterative development methodology based on continuous AI loops, pioneered by Geoffrey Huntley.

Core concept: the same prompt is fed to the agent repeatedly. The self-referential aspect comes from the agent seeing its own previous work in workspace files and git history, not from feeding old output back as input.

Each iteration:
1. The agent receives the same prompt.
2. Works on the task, modifying files and running verification.
3. Finishes its turn.
4. Antigravity's `Stop` hook intercepts normal completion (`NO_TOOL_CALL`) and returns `{"decision": "continue", "reason": ...}` with the prompt again.
5. The agent sees its previous work in the files and iterates until completion.

### Starting a Ralph Loop

Tell the agent your task along with options:

```text
Start a ralph loop: "Build a REST API for todos" --max-iterations 20 --completion-promise "COMPLETE"
```

Options:
- `--max-iterations N` — max iterations before auto-stop
- `--completion-promise "TEXT"` — phrase to signal completion

State is stored in `.agents/ralph/scratchpad.md`.

### Cancelling a Ralph Loop

Ask the agent to cancel the ralph loop (`cancel-ralph`). It removes `.agents/ralph/` and reports the iteration count. Canceling a running turn in Antigravity (`USER_CANCELED`) also pauses the hook without looping.

### Completion Promises

To signal completion, the agent outputs a `<promise>` tag:

```text
<promise>TASK COMPLETE</promise>
```

The `Stop` hook scans the conversation transcript for this exact tag. Without it (or `--max-iterations`), Ralph continues until cancelled.

### When to Use Ralph

**Good for:**
- Well-defined tasks with clear, verifiable success criteria
- Iterative development and test-driven refinement
- Greenfield tasks with automated checks

**Not good for:**
- Tasks requiring human judgment or open-ended design decisions
- One-shot edits
- Tasks with unclear success criteria

Note: Antigravity also offers the built-in `/goal` slash command for thorough long-running goals.

### Learn More

- Original technique: https://ghuntley.com/ralph/
- Ralph Orchestrator: https://github.com/mikeyobrien/ralph-orchestrator

## Output

Present the above information clearly to the user, tailored to their specific question.

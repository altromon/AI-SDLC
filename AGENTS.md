# Universal Agent Directives - AI-SDLC Framework

Canonical Reference: [`process/09_agent_protocols.md`](process/09_agent_protocols.md) and [`process/11_git_branching_and_lifecycle.md`](process/11_git_branching_and_lifecycle.md).

This file provides universal instructions and guardrails for all AI pair programming agents (Antigravity, Cursor, Claude Code, Windsurf, Copilot, Aider, Codex) operating in this repository.

---

## 1. The 6 Unbreakable Commandments of Agents

1. **FORBIDDEN TO OPERATE, COMMIT, OR MODIFY ON PROTECTED BRANCHES (`main`, `master`, `release/*`)**:
   - Direct file edits, commits, or auto-merges on protected branches are strictly forbidden.
   - **Mandatory Branch-Before-Change Protocol**: Whenever proceeding with a change from any conversation or session, the agent MUST first verify the active branch (`git symbolic-ref --short HEAD` or `git rev-parse --abbrev-ref HEAD`).
   - If currently on a protected branch (`main`, `master`, `release/*`), the agent MUST create and switch to a dedicated working branch (`feat/<CHG-ID>-<slug>` or `task/<PARENT-ID>/<TSK-ID>-<slug>`) BEFORE modifying or creating any files.
   - Both Antigravity lifecycle hooks (`.agent/hooks.json`) and Git hooks (`.git/hooks/pre-commit`) actively enforce this guardrail across all IDEs and terminals.
2. **FORBIDDEN TO INVENT PRODUCT OR ARCHITECTURE DECISIONS**:
   - Formulate open questions (`open-questions`) when encountering ambiguities. Never assume undocumented behavior.
3. **FORBIDDEN TO INTRODUCE DEPENDENCIES WITHOUT LICENSE INSPECTION**:
   - Inspect `license-policy.yaml`. Viral copyleft licenses (`GPL`/`AGPL`) or paid commercial licenses (`BSL`/`SSPL`) are strictly blocked without human authorization.
4. **FORBIDDEN TO IGNORE CYBERSECURITY & PRIVACY (SECURITY-BY-DEFAULT & PRIVACY-BY-DEFAULT)**:
   - Sanitize inputs, enforce Zero Trust enclaves, prevent PII leaks in logs/prompts (`privacy-policy.yaml`), and provide mitigation tests (`@security`, `@privacy`).
5. **MANDATORY CRYPTOGRAPHIC CITATION**:
   - Every spec, task, or sidecar must cite upstream artifacts using canonical IDs and Unix LF-normalized SHA-256 hashes.
6. **MANDATORY CLEAN CONTEXT WINDOW ISOLATION PER SPECIALIST AGENT**:
   - Never execute two distinct specialist roles (e.g., `agent-qa-engineer` and `agent-developer`, or `agent-developer` and `agent-security-auditor`) inside the same conversation context window.
   - **Subagent-Capable IDEs (Antigravity, Claude Code, GitHub Copilot)**: Always delegate each phase to a dedicated subagent (`invoke_subagent`, `Task` / `.claude/agents/`, or `@agent-*`) so every specialist runs in a fresh, isolated context window reading state strictly from disk (`specs/`, `handoff.yaml`, `get_active_handoff`).
   - **Single-Thread / Rule-Based IDEs (Cursor, Windsurf, Aider)**: Persist all phase artifacts to disk, emit the canonical Workflow Handoff block (`templates/workflow/agent-handoff.template.md`), and instruct the human user to open a **New Chat / Clean Context** (or `/clear` / `/compact`) before invoking the next role prompt.

---

## 2. Universal Git Hooks

This repository uses automated Git hooks installed in `.git/hooks/`:
- **`pre-commit`**: Universal Protected Branches Guard. Blocks direct commits to `main`, `master`, and `release/*` across ALL IDEs (VS Code, Cursor, Windsurf, JetBrains, Terminal, etc.).
- **`prepare-commit-msg`**: Automatic Commit Trailer Injection. Injects telemetry and traceable metadata (`Task-ID`, `Parent-Ref`, `Author-Type`, `AI-Model`, `AI-Reasoning-Effort`). When committing as an AI agent in multi-model IDEs (e.g. Antigravity, Cursor), always include an explicit `AI-Model: <active-model>` trailer in the commit message (or pass `AI_MODEL=<active-model>`) so the hook records the real model instead of falling back to a generic IDE identifier, and declare `AI-Reasoning-Effort: <low|medium|high|max>` (or `AI_REASONING_EFFORT=<level>`) when a reasoning effort level is active.

To reinstall or verify hooks at any time:
```bash
pnpm run git:hook:install
```

---

## 3. Essential Pre-Flight Commands

- **Context Budget Rule (MCP-First)**: Hydrate task context via `get_task_context` (`npx aisdlc context pack <TSK-ID>`), explore code with `query_code_graph`, and search specs with `search_specs` first. Treat `process/*.md` as on-demand reference only — never bulk-read them upfront.
- **PDaC v0.3 (`v1alpha2`) Domain Model**: Author product specifications in `UC -> TERM -> LC -> SB` (`derived-from`, closed `v1alpha2` schemas, lowercase `PRODUCT101` filenames; compile `SB-*`/`LC-*` into `.feature` via `npx aisdlc gherkin extract`, recite via `npx aisdlc pdac recite`, and emit `reports/verification-evidence.json`).

```bash
# 1. Pre-flight auto-fix for Gherkin and citation digests
pnpm run check:fix

# 2. Complete verification across all 11 Quality Gates
pnpm run verify:all

# 3. Unit and integration tests
pnpm test

# 4. Strict TypeScript typechecking
pnpm run typecheck
```

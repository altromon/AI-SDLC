---
id: FR-068-LANGUAGE-AGNOSTIC-TEST-STACK-001
type: functional-requirement
title: language-agnostic-test-stack-detection-and-polyglot-web-e2e-drivers
status: draft
derived-from:
  - UC-068-LANGUAGE-AGNOSTIC-TEST-STACK
  - BR-SPEC-TRACEABILITY-INVARIANT
verification:
  - scenario-ref: SB-068-NOMINAL-NESTED-STACK-AND-WEB-DRIVER
  - scenario-ref: SB-068-FAIL-1-UNCONFIGURED-OR-STUB-E2E
uses-terms:
  - TERM-068-LANGUAGE-AGNOSTIC-TEST-STACK
---

## Requirement
1. `detectDefaultScaffoldLanguage(rootDir)` in `packages/cli/src/commands/check.ts` MUST scan bounded subdirectories and Phase 0 configs (`.aisdlc.json`, `quality-policy.yaml`) for `py`, `go`, `rs`, `cs`, and `ts`, returning `null` (never silently defaulting to `'ts'`) when unconfigured.
2. `MODALITY_DRIVER_SIGNATURES.web` in `packages/core/src/verifiers/test-discovery.ts` MUST recognize Playwright/browser bindings in C# (`Microsoft.Playwright`), Python (`playwright.sync_api`/`async_api`), Go (`playwright-go`), Rust (`playwright`), and JS/TS.
3. `.agent/agents/agent-qa-engineer.md` and `.agent/rules/ai-sdlc-testing.md` MUST enforce Single-Runtime QA Discipline uniformly across all supported stacks.

## Rationale
Prevents non-Node repositories from being polluted with Node/TS test scaffolding or blocked by TS-centric E2E driver checks.

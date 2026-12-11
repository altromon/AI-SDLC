---
id: UC-068-LANGUAGE-AGNOSTIC-TEST-STACK
type: use-case
title: Language-Agnostic Test Stack Detection, Polyglot Web E2E Driver Signatures, and Single-Runtime QA Discipline
status: draft
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
  - ACT-TECH-LEAD
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-068-LANGUAGE-AGNOSTIC-TEST-STACK
---

# UC-068-LANGUAGE-AGNOSTIC-TEST-STACK: Language-Agnostic Test Stack Detection, Polyglot Web E2E Driver Signatures, and Single-Runtime QA Discipline

## Summary
As an ACT-HUMAN-ENGINEER
I want `aisdlc` to detect the project's primary test stack across nested subdirectories and Phase 0 specs, recognize polyglot Web E2E driver signatures (Playwright bindings in C#, Python, Go, Rust, and TS), and enforce single-runtime QA discipline
To prevent `aisdlc` from silently defaulting to TypeScript/Node.js or rejecting native-language E2E tests on non-Node repositories.

## Preconditions
- `[PRE-1]` The repository is managed with AI-SDLC targeting one or more supported test stacks (`ts`, `py`, `go`, `rs`, `cs`) via manifests or Phase 0 configuration (`.aisdlc.json` / `quality-policy.yaml`).

## Main Flow
1. `aisdlc check --fix` or `aisdlc gherkin scaffold` invokes `detectDefaultScaffoldLanguage(rootDir)` scanning bounded subdirectories and Phase 0 config (`STACK-DETECTING -> NATIVE-BDD-E2E-VERIFYING`).
2. `detectDefaultScaffoldLanguage(rootDir)` resolves the native stack (`cs`, `py`, `go`, `rs`, or `ts`) without introducing any secondary test runtime.
3. `verifyQualityGate()` / `auditUiComponents()` matches native Web E2E driver signatures in `MODALITY_DRIVER_SIGNATURES.web` and passes the UI/E2E modality gate (`NATIVE-BDD-E2E-VERIFYING -> NATIVE-STACK-VERIFIED`).

## Failure Conditions
- `[FAIL-1 -> PRE-1]` If no manifest or Phase 0 stack config exists, `detectDefaultScaffoldLanguage` returns `null` without emitting spurious `.steps.ts` files; if a Web E2E test lacks a valid `MODALITY_DRIVER_SIGNATURES.web` signature, `auditUiComponents()` rejects it (`STACK-OR-DRIVER-REJECTED`).

## Non-Functional Constraints
- **Language Agnosticism & Bounded Traversal**: Uniform handling across `ts`, `py`, `go`, `rs`, and `cs` while skipping build/dependency caches (`node_modules`, `.git`, `bin`, `obj`, `dist`, `target`, `.venv`, `__pycache__`).

---
id: LC-068-LANGUAGE-AGNOSTIC-TEST-STACK-LIFECYCLE
type: domain-lifecycle
title: Language-Agnostic Test Stack Detection and E2E Verification Lifecycle
status: draft
subject: TERM-068-LANGUAGE-AGNOSTIC-TEST-STACK
states:
  - id: STACK-DETECTING
    title: Detecting Project Stack in Manifests or Phase 0 Config
    initial: true
  - id: NATIVE-BDD-E2E-VERIFYING
    title: Verifying Native BDD Steps and Polyglot Web E2E Drivers
  - id: NATIVE-STACK-VERIFIED
    title: Native Stack Steps and E2E Drivers Verified
    terminal: true
  - id: STACK-OR-DRIVER-REJECTED
    title: Unconfigured Stack Skipped or Stub E2E Driver Rejected
    terminal: true
transitions:
  - id: TR-068-DETECT-STACK
    title: Resolve Native Stack Without Silent TS Fallback
    from:
      - STACK-DETECTING
    to: NATIVE-BDD-E2E-VERIFYING
    trigger: Nested manifest or Phase 0 config resolves cs, py, go, rs, or ts
  - id: TR-068-VERIFY-E2E
    title: Accept Native Playwright Web E2E Driver Signature
    from:
      - NATIVE-BDD-E2E-VERIFYING
    to: NATIVE-STACK-VERIFIED
    trigger: auditUiComponents matches polyglot driver signature in MODALITY_DRIVER_SIGNATURES.web
  - id: TR-068-REJECT-OR-SKIP
    title: Return Null on Unconfigured Stack or Block Stub E2E Test
    from:
      - NATIVE-BDD-E2E-VERIFYING
    to: STACK-OR-DRIVER-REJECTED
    trigger: No stack is configured (returns null) or E2E test lacks a valid driver signature
---

## Purpose

Defines the deterministic lifecycle for language-agnostic stack detection and polyglot Web E2E verification (`UC-068-LANGUAGE-AGNOSTIC-TEST-STACK`).

## Invariants

`detectDefaultScaffoldLanguage` never silently defaults to `'ts'`, and single-runtime projects never introduce an unapproved secondary test runtime.

## State Semantics

- `STACK-DETECTING`: initial state scanning bounded subdirectories and Phase 0 config (`.aisdlc.json`, `quality-policy.yaml`).
- `NATIVE-BDD-E2E-VERIFYING`: intermediate state checking scaffolded steps and `MODALITY_DRIVER_SIGNATURES.web`.
- [NATIVE-STACK-VERIFIED -> NOMINAL]
- [STACK-OR-DRIVER-REJECTED -> FAIL]

## Transition Semantics

- `TR-068-DETECT-STACK`: `STACK-DETECTING -> NATIVE-BDD-E2E-VERIFYING` when stack is resolved.
- `TR-068-VERIFY-E2E`: `NATIVE-BDD-E2E-VERIFYING -> NATIVE-STACK-VERIFIED` when native Playwright/DOM driver signature matches.
- `TR-068-REJECT-OR-SKIP`: `STACK-DETECTING | NATIVE-BDD-E2E-VERIFYING -> STACK-OR-DRIVER-REJECTED` on unconfigured stack (`null`) or stub test.

## Boundaries

Applies to `check.ts`, `test-discovery.ts`, `agent-qa-engineer.md`, and `ai-sdlc-testing.md`.

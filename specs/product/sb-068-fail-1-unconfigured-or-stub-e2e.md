---
id: SB-068-FAIL-1-UNCONFIGURED-OR-STUB-E2E
type: structured-behaviour
title: Return null on unconfigured stack and block stub Web E2E tests
status: draft
illustrates:
  - UC-068-LANGUAGE-AGNOSTIC-TEST-STACK
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-068-LANGUAGE-AGNOSTIC-TEST-STACK-LIFECYCLE
  transition: TR-068-REJECT-OR-SKIP
given:
  - an empty repository without manifests or Phase 0 stack config, or a stub Web E2E test without driver signatures
when: detectDefaultScaffoldLanguage or verifyQualityGate executes
then:
  - detectDefaultScaffoldLanguage returns null without generating spurious .steps.ts files
  - verifyQualityGate rejects the stub Web E2E test in untestedUiComponents
uses-terms:
  - TERM-068-LANGUAGE-AGNOSTIC-TEST-STACK
---

## Intent

[COVERS: FAIL-1]
Verifies zero silent `'ts'` fallback on unconfigured repos and rejection of stub Web E2E tests lacking valid driver signatures.

## Boundaries

Covers `[FAIL-1 -> PRE-1]` on `UC-068-LANGUAGE-AGNOSTIC-TEST-STACK` and `TR-068-REJECT-OR-SKIP`.

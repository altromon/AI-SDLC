---
id: SB-068-NOMINAL-NESTED-STACK-AND-WEB-DRIVER
type: structured-behaviour
title: Detect nested non-Node stack and accept native Playwright Web E2E driver
status: draft
illustrates:
  - UC-068-LANGUAGE-AGNOSTIC-TEST-STACK
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-068-LANGUAGE-AGNOSTIC-TEST-STACK-LIFECYCLE
  transition: TR-068-VERIFY-E2E
given:
  - a repository with a nested manifest under src/ or Phase 0 config and no root package.json
  - a web UI component tested with its native-language Playwright API
when: detectDefaultScaffoldLanguage and verifyQualityGate execute
then:
  - detectDefaultScaffoldLanguage returns the native stack language without falling back to ts
  - MODALITY_DRIVER_SIGNATURES.web accepts the native Playwright test and untestedUiComponents is empty
uses-terms:
  - TERM-068-LANGUAGE-AGNOSTIC-TEST-STACK
---

## Intent

[COVERS: NOMINAL]
Verifies nested/Phase-0 stack detection and polyglot Web E2E driver recognition across C#, Python, Go, Rust, and TypeScript.

## Boundaries

Covers `TR-068-VERIFY-E2E` (`NATIVE-BDD-E2E-VERIFYING -> NATIVE-STACK-VERIFIED`) and `FR-068-LANGUAGE-AGNOSTIC-TEST-STACK-001`.

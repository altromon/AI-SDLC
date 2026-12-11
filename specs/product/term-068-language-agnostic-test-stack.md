---
id: TERM-068-LANGUAGE-AGNOSTIC-TEST-STACK
type: domain-term
title: Language-Agnostic Test Stack and Single-Runtime QA
status: draft
defined-in: BC-AI-SDLC-GOVERNANCE
---

## Definition

Recursive and Phase-0-aware stack detection (`detectDefaultScaffoldLanguage`) paired with polyglot Web E2E driver signatures (`MODALITY_DRIVER_SIGNATURES.web`) and a single-runtime QA discipline that keeps BDD steps and E2E tests in the project's agreed language without silent `'ts'` fallback.

## Distinguish From

Differs from TypeScript-defaulting root-only manifest checks that emit spurious `.steps.ts` files or introduce an unapproved Node.js test runtime in non-Node projects.

## Usage

Enforced by `aisdlc check --fix`, `aisdlc gherkin scaffold`, `auditUiComponents()`, and `.agent/rules/ai-sdlc-testing.md`.

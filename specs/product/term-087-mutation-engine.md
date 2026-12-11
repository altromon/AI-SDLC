---
id: TERM-087-MUTATION-ENGINE
type: domain-term
title: Mutation Engine
status: draft
defined-in: BC-AI-SDLC-GOVERNANCE
---


## Definition

A stack-specific mutation testing tool supported by gate `AISDLC007` and identified by a closed engine id: `stryker-js` (TypeScript/JavaScript), `stryker-net` (C#/.NET), `pitest` (Java/Kotlin), `mutmut` (Python), `cargo-mutants` (Rust), or `gremlins` (Go). Each engine produces a native report that `@aisdlc/core` normalizes deterministically into a common mutation report summary (score, killed, survived, timeout, no coverage, compile error, ignored, total mutants).

## Distinguish From

Differs from the test runner (e.g., vitest, xUnit, JUnit, pytest), which only executes tests, and from the coverage tool feeding the coverage gate, which measures executed lines rather than killed mutants.

## Usage

Resolved by `aisdlc verify mutation` through stack auto-detection or the explicit `--engine <id>` override, reported per stack by `aisdlc doctor`, and used as the key of `TERM-087-PER-ENGINE-MUTATION-BASELINE` entries in `quality-baseline.json`.

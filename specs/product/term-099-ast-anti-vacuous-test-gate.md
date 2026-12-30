---
id: TERM-099-AST-ANTI-VACUOUS-TEST-GATE
type: domain-term
title: Dedicated Gate 16 Polyglot AST Anti-Vacuous Test Quality Verifier
status: draft
defined-in: BC-AI-SDLC-GOVERNANCE
---


## Definition

A deterministic, additive (`SemVer 7.0.0 -> 7.1.0`, `profile: minor`, zero breaking JSON Schema changes) quality governance capability within `BC-AI-SDLC-GOVERNANCE` exposed as dedicated Quality Gate 16 (`aisdlc verify test-quality`, `pnpm run verify:test-quality`, `STANDARD_AISDLC_SCRIPTS['verify:test-quality']`, and MCP `verify_test_quality`, orchestrated inside `aisdlc verify all`, `aisdlc check`, and MCP `verify({ profile: "full" })` via `composite-gates.ts`). It performs polyglot static test-quality analysis across 6 language ecosystems—using native `ts-morph` AST analysis per test case (`it`, `test`, `it.each`, `test.each`) for TypeScript/JavaScript (immune to false positives on string/template-literal test fixtures) and deterministic comment- and string-stripped structural scanners per test function/method for Python (`def test_*`), Go (`func Test*`), Rust (`#[test] fn *`), C# (`[Fact]`/`[Theory]`/`[Test]`), and Java (`@Test`)—to fail-closed block 5 concrete vacuous or useless test defect classes: (1) `TAUTOLOGICAL_ASSERTION` (literal/constant tautologies, self-comparisons, and TS/JS AST local immutable-literal constant-folded tautologies), (2) `ASSERTIONLESS_TEST` (test case body with zero assertions and no recognized assertion/verification helper call), (3) `SWALLOWED_EXCEPTION` (empty or comment-only `catch` or Python `except: pass` silently swallowing failures, while permitting `finally {}` cleanup), (4) `TRIVIAL_EMPTY_TEST` (empty test body with zero executable statements), and (5) `NO_SUT_COUPLING_TEST` (assertions evaluating only local literals/constants without referencing any imported/external SUT symbol, helper, CLI, filesystem, or runtime call).

## Distinguish From

Differs from Gate 4 (`aisdlc verify testing`), which checks test coverage, mutation thresholds, and test-to-requirement traceability execution, and from Gate 15 (`aisdlc verify architecture`, `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE`), which audits closed arc42 schemas, `verification[]` evidence, and `code-graph` component boundaries. Gate 16 specifically inspects the static AST/structural integrity of individual test cases across 6 languages to detect and block vacuous or theatre tests before merge.

## Usage

Enforced via CLI (`aisdlc verify test-quality`, `aisdlc verify all`, `aisdlc check`), npm script (`pnpm run verify:test-quality`, `STANDARD_AISDLC_SCRIPTS['verify:test-quality']`), MCP (`verify_test_quality`, `verify({ profile: "full" })` in `composite-gates.ts`), self-dogfooded across AI-SDLC and `examples/sentinel-core`, and codified in `agent-templates.ts` (`agent-qa-engineer`, `agent-developer`, `agent-auditor`, `agent-adversary` synced across 5 IDEs via `pnpm run sync:agents`) and holistic v7.1.0 documentation (`site/`, `docs/`, READMEs, `manuals/`, `process/`) within `BC-AI-SDLC-GOVERNANCE`.

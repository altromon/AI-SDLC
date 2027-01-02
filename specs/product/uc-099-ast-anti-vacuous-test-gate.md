---
id: UC-099-AST-ANTI-VACUOUS-TEST-GATE
type: use-case
title: Dedicated Gate 16 Polyglot AST Anti-Vacuous Test Quality Verifier
status: draft
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
  - ACT-TECH-LEAD
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-099-AST-ANTI-VACUOUS-TEST-GATE
---


# UC-099-AST-ANTI-VACUOUS-TEST-GATE: Dedicated Gate 16 Polyglot AST Anti-Vacuous Test Quality Verifier

## Summary
As an ACT-HUMAN-ENGINEER
I want a dedicated Quality Gate 16 (`aisdlc verify test-quality` / `pnpm run verify:test-quality` / MCP `verify_test_quality`, orchestrated inside `aisdlc verify all`, `aisdlc check`, and MCP `verify({ profile: "full" })`) that statically analyzes test suites across 6 language ecosystems (native `ts-morph` AST for TypeScript/JavaScript plus deterministic comment- and string-stripped structural scanners for Python, Go, Rust, C#, and Java)
To ensure vacuous, tautological, assertionless, empty, exception-swallowing, or SUT-decoupled tests are fail-closed blocked before merge without false positives on string/template-literal test fixtures or breaking changes to existing JSON Schemas (`SemVer 7.0.0 -> 7.1.0`).

## Preconditions
- `[PRE-1]` The repository contains automated test files written in one or more supported language ecosystems (TypeScript/JavaScript, Python, Go, Rust, C#, or Java).
- `[PRE-2]` `ACT-HUMAN-ENGINEER` or `ACT-AI-AGENT` invokes dedicated Gate 16 (`aisdlc verify test-quality`, `pnpm run verify:test-quality`, or MCP `verify_test_quality`), either standalone or orchestrated via `aisdlc verify all`, `aisdlc check`, or MCP `verify({ profile: "full" })`.

## Main Flow
1. `ACT-HUMAN-ENGINEER` or `ACT-AI-AGENT` invokes dedicated Gate 16 (`aisdlc verify test-quality` / `pnpm run verify:test-quality` / MCP `verify_test_quality`), transitioning `LC-099-TEST-QUALITY-VERIFICATION-LIFECYCLE` from `TQV-PENDING` to `TQV-ANALYZING`.
2. Gate 16 discovers repository test files across all 6 supported language ecosystems and routes each file to its deterministic analyzer:
   - **TypeScript / JavaScript**: native `ts-morph` AST analysis per test case (`it`, `test`, `it.each`, `test.each`), immune to false positives on string/template-literal test fixtures.
   - **Python, Go, Rust, C#, Java**: deterministic structural scanners per test function/method (`def test_*`, `func Test*`, `#[test] fn *`, `[Fact]`/`[Theory]`/`[Test]`, `@Test`), stripping comments and string literals before inspection.
3. For every discovered test case, Gate 16 evaluates all 5 vacuous/useless test defect classes:
   - `TAUTOLOGICAL_ASSERTION`: literal/constant tautologies (`expect(true).toBe(true)`, `expect(1).toBe(1)`, `expect(true).toBeTruthy()`, `assert.ok(true)`, `assert True`, `assert 1 == 1`, `Assert.True(true)`, `assert!(true)`, `assert_eq!(1, 1)`, `assertEquals(1, 1)`, `assert.True(t, true)`), self-comparisons (`expect(x).toBe(x)`, `assert x == x`), and local constant-folded tautologies in TS/JS AST (`const ok = true; expect(ok).toBe(true)` where `ok` is an immutable literal binding).
   - `ASSERTIONLESS_TEST`: test case body has zero assertions and invokes no recognized assertion/test-fail/BDD-runner primitive (`expect`, `assert`, `assert.*`, `should`, `toThrow`, `t.Fatal`/`t.Error`/`t.Fail`, `pytest.raises`, `executeBddFeature`, `runBddScenario`, `expectError`, `fail`, `Assert.*`, `assert!`/`assert_eq!`/`assert_ne!`, `#[should_panic]`) or strictly file-local `assert*`/`expect*` helper whose own AST body asserts or throws (no blanket `verify*`/`check*` allowlist).
   - `SWALLOWED_EXCEPTION`: empty `catch {}`, comment-only `catch`, or Python `except: pass` inside a test body silently swallowing assertion or runtime failures (while permitting cleanup inside `finally {}`).
   - `TRIVIAL_EMPTY_TEST`: empty test body with zero executable statements (`() => {}`, `pass`, `...`, `{}`).
   - `NO_SUT_COUPLING_TEST`: test case whose assertions evaluate only local literals/constants without referencing any imported/external SUT symbol, helper, CLI, filesystem, or runtime call.
4. When every analyzed test case across all discovered test files passes with zero violations, Gate 16 reports a passing deterministic summary (including files scanned, test cases analyzed, and 0 violations), self-dogfooding cleanly on AI-SDLC's own repository (`pnpm run verify:test-quality`) and `examples/sentinel-core`.
5. Specialist agent templates (`agent-qa-engineer`, `agent-developer`, `agent-auditor`, `agent-adversary`) synchronized across all 5 IDEs via `pnpm run sync:agents`, `STANDARD_AISDLC_SCRIPTS['verify:test-quality']`, and v7.1.0 documentation (`site/`, `docs/`, READMEs, `manuals/`, `process/`) reflect Gate 16. The lifecycle transitions to `TQV-VERIFIED`.

## Failure Conditions
- `[FAIL-1 -> PRE-1]` Verification transitions to `TQV-FAILED` and fails closed with deterministic actionable diagnostics (file path, line number, test name, defect class, and fixed deterministic remediation message (zero raw test source echo per PRIV-REQ-099-01)) whenever any discovered test case across TypeScript/JavaScript, Python, Go, Rust, C#, or Java exhibits one or more of the 5 vacuous test defect classes (`TAUTOLOGICAL_ASSERTION`, `ASSERTIONLESS_TEST`, `SWALLOWED_EXCEPTION`, `TRIVIAL_EMPTY_TEST`, or `NO_SUT_COUPLING_TEST`).

## Non-Functional Constraints
- **Additive Minor Release (`SemVer 7.0.0 -> 7.1.0`, Zero Breaking Schema Changes)**: Gate 16 is strictly additive (`profile: minor`) with zero breaking changes to existing JSON Schemas in `schemas/`.
- **False-Positive Immunity on Fixtures & Cleanup Blocks**: TypeScript/JavaScript analysis MUST use native `ts-morph` AST parsing so vacuous-looking patterns embedded inside string or template-literal test fixtures never trigger false positives; Python, Go, Rust, C#, and Java scanners MUST strip comments and string literals prior to structural inspection; and `finally {}` cleanup blocks MUST NOT be flagged as `SWALLOWED_EXCEPTION`.
- **Unified Gate Orchestration**: Gate 16 (`aisdlc verify test-quality` / `pnpm run verify:test-quality` / MCP `verify_test_quality`) MUST be registered in `STANDARD_AISDLC_SCRIPTS['verify:test-quality']` and orchestrated inside `aisdlc verify all`, `aisdlc check`, and MCP `verify({ profile: "full" })` (`composite-gates.ts`).
- **Self-Dogfooding Guarantee**: Gate 16 MUST pass with 0 violations on both the AI-SDLC repository itself and `examples/sentinel-core`.

---
id: FR-099-AST-ANTI-VACUOUS-TEST-GATE-001
type: functional-requirement
title: Dedicated Gate 16 Polyglot AST Anti-Vacuous Test Quality Verifier, Composite Orchestration, 5-IDE Agent Directives, and v7.1.0 Holistic Documentation
status: draft
derived-from:
  - UC-099-AST-ANTI-VACUOUS-TEST-GATE
  - BR-SPEC-TRACEABILITY-INVARIANT
verification:
  - scenario-ref: SB-099-NOMINAL-POLYGLOT-TEST-QUALITY-VERIFICATION
  - scenario-ref: SB-099-FAIL-VACUOUS-AND-TAUTOLOGICAL-TESTS
uses-terms:
  - TERM-099-AST-ANTI-VACUOUS-TEST-GATE
---


## Requirement

1. **Dedicated Quality Gate 16 & Additive Composite Orchestration (`SemVer 7.0.0 -> 7.1.0`, `profile: minor`)**:
   - The framework MUST introduce dedicated Quality Gate 16 exposed via CLI (`aisdlc verify test-quality`), standard npm script (`pnpm run verify:test-quality` registered in `STANDARD_AISDLC_SCRIPTS['verify:test-quality']`), and MCP tool (`verify_test_quality`).
   - Gate 16 MUST be orchestrated inside `aisdlc verify all` (as Gate 16), `aisdlc check`, and MCP `verify({ profile: "full" })` (`composite-gates.ts`).
   - This increment MUST be strictly additive (`profile: minor`, `SemVer 7.0.0 -> 7.1.0`) with zero breaking changes to existing JSON Schemas in `schemas/`.

2. **Polyglot Static Analysis Engine Across 6 Language Ecosystems**:
   - **TypeScript / JavaScript**: Gate 16 MUST perform native `ts-morph` AST analysis per test case (`it`, `test`, `it.each`, `test.each`), ensuring complete immunity to false positives on vacuous-looking snippets embedded inside string literals or template-literal test fixtures.
   - **Python, Go, Rust, C#, Java**: Gate 16 MUST execute deterministic structural scanners per test function/method (`def test_*`, `func Test*`, `#[test] fn *`, `[Fact]`/`[Theory]`/`[Test]`, `@Test`), stripping comments and string literals prior to inspection.

3. **Fail-Closed Blocking of 5 Concrete Vacuous / Useless Test Defect Classes**:
   - **`TAUTOLOGICAL_ASSERTION`**: MUST detect and fail closed on literal/constant tautologies (`expect(true).toBe(true)`, `expect(1).toBe(1)`, `expect(true).toBeTruthy()`, `assert.ok(true)`, `assert True`, `assert 1 == 1`, `Assert.True(true)`, `assert!(true)`, `assert_eq!(1, 1)`, `assertEquals(1, 1)`, `assert.True(t, true)`), self-comparisons (`expect(x).toBe(x)`, `assert x == x`), and local constant-folded tautologies in TypeScript/JavaScript AST (`const ok = true; expect(ok).toBe(true)` where `ok` is an immutable literal binding).
   - **`ASSERTIONLESS_TEST`**: MUST detect and fail closed when a test case body contains zero assertions and invokes no recognized assertion/test-fail/BDD-runner primitive (`expect`, `assert`, `assert.*`, `should`, `toThrow`, `t.Fatal`/`t.Error`/`t.Fail`, `pytest.raises`, `executeBddFeature`, `runBddScenario`, `expectError`, `fail`, `Assert.*`, `assert!`/`assert_eq!`/`assert_ne!`, `#[should_panic]`) or strictly file-local `assert*`/`expect*` helper whose own AST body asserts or throws (explicitly excluding blanket `verify*`/`check*`).
   - **`SWALLOWED_EXCEPTION`**: MUST detect and fail closed on empty `catch {}`, comment-only `catch`, or Python `except: pass` inside a test body that silently swallows assertion or runtime failures, while permitting cleanup statements inside `finally {}`.
   - **`TRIVIAL_EMPTY_TEST`**: MUST detect and fail closed on empty test bodies with zero executable statements (`() => {}`, `pass`, `...`, `{}`).
   - **`NO_SUT_COUPLING_TEST`**: MUST detect and fail closed on test cases whose assertions evaluate only local literals/constants without referencing any imported/external SUT symbol, helper, CLI, filesystem, or runtime call.

4. **Self-Dogfooding, 5-IDE Specialist Agent Directives & Holistic v7.1.0 Documentation**:
   - Gate 16 MUST pass with 0 violations when self-dogfooded against AI-SDLC's own repository (`pnpm run verify:test-quality`) and `examples/sentinel-core`.
   - `agent-templates.ts` MUST be updated for `agent-qa-engineer`, `agent-developer`, `agent-auditor`, and `agent-adversary` to mandate anti-vacuous test discipline and Gate 16 verification, and synchronized across all 5 supported IDEs via `pnpm run sync:agents`.
   - Holistic v7.1.0 documentation updates MUST be delivered across the GitHub Page (`site/`), Zensical `docs/`, READMEs, `manuals/` (`UC-099`), and `process/`.

## Rationale

Even with high line coverage and traceability gates, AI-generated or rushed tests can pass vacuously through tautological assertions, empty test bodies, swallowed exceptions, missing assertions, or local-only checks decoupled from the system under test. Isolating polyglot AST/structural anti-vacuous test analysis into dedicated Quality Gate 16 (`aisdlc verify test-quality` / MCP `verify_test_quality`) closes this loophole deterministically across 6 language ecosystems while preserving zero breaking schema changes (`SemVer 7.0.0 -> 7.1.0`).

---
id: SB-099-FAIL-VACUOUS-AND-TAUTOLOGICAL-TESTS
type: structured-behaviour
title: Fail Closed on Tautological, Assertionless, Swallowed-Exception, Trivial-Empty, or SUT-Decoupled Tests Across 6 Languages
status: draft
illustrates:
  - UC-099-AST-ANTI-VACUOUS-TEST-GATE
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-099-TEST-QUALITY-VERIFICATION-LIFECYCLE
  transition: TR-099-FAIL
given:
  - "a repository containing one or more test files across TypeScript/JavaScript, Python, Go, Rust, C#, or Java with at least one test case exhibiting one or more of the 5 vacuous test defect classes: (a) TAUTOLOGICAL_ASSERTION such as literal/constant tautologies (expect(true).toBe(true), expect(1).toBe(1), expect(true).toBeTruthy(), assert.ok(true), assert True, assert 1 == 1, Assert.True(true), assert!(true), assert_eq!(1, 1), assertEquals(1, 1), assert.True(t, true)), self-comparisons (expect(x).toBe(x), assert x == x), or TS/JS AST local immutable-literal constant-folded tautologies (const ok = true; expect(ok).toBe(true)); (b) ASSERTIONLESS_TEST with zero assertions and no recognized assertion/test-fail/BDD-runner primitive or file-local asserting assert*/expect* helper call (blanket verify*/check* calls are NOT recognized); (c) SWALLOWED_EXCEPTION via empty catch {}, comment-only catch, no-op/swallow catch, or Python except: pass inside a test body; (d) TRIVIAL_EMPTY_TEST with zero executable statements (() => {}, pass, ..., {}); or (e) NO_SUT_COUPLING_TEST whose assertions evaluate only local literals/constants without referencing any imported/external SUT symbol, helper, CLI, filesystem, or runtime call"
when: "dedicated Gate 16 (aisdlc verify test-quality, pnpm run verify:test-quality, or MCP verify_test_quality, standalone or orchestrated via aisdlc verify all, aisdlc check, or MCP verify with profile full) is executed against the repository"
then:
  - "Gate 16 fails closed with deterministic actionable diagnostics reporting the offending file path, line number, test name, exact defect class (TAUTOLOGICAL_ASSERTION, ASSERTIONLESS_TEST, SWALLOWED_EXCEPTION, TRIVIAL_EMPTY_TEST, or NO_SUT_COUPLING_TEST), and remediation guidance"
  - "LC-099-TEST-QUALITY-VERIFICATION-LIFECYCLE transitions to TQV-FAILED so vacuous, tautological, and theatre tests are strictly blocked before merge"
uses-terms:
  - TERM-099-AST-ANTI-VACUOUS-TEST-GATE
---


## Intent

[COVERS: FAIL-1]
Verifies fail-closed detection and blocking across all 5 vacuous test defect classes in dedicated Quality Gate 16 (`aisdlc verify test-quality` / `pnpm run verify:test-quality` / MCP `verify_test_quality`):
1. `TAUTOLOGICAL_ASSERTION`: literal/constant tautologies, self-comparisons (`expect(x).toBe(x)`, `assert x == x`), and local constant-folded tautologies in TS/JS AST (`const ok = true; expect(ok).toBe(true)`).
2. `ASSERTIONLESS_TEST`: test case body containing zero assertions and invoking no recognized assertion/test-fail/BDD-runner primitive (`expect`, `assert`, `assert.*`, `should`, `toThrow`, `t.Fatal`/`t.Error`/`t.Fail`, `pytest.raises`, `executeBddFeature`, `runBddScenario`, `expectError`, `fail`, `Assert.*`, `assert!`/`assert_eq!`/`assert_ne!`, `#[should_panic]`) or strictly file-local `assert*`/`expect*` helper whose own AST body asserts or throws (explicitly excluding blanket `verify*`/`check*`).
3. `SWALLOWED_EXCEPTION`: empty `catch {}`, comment-only `catch`, or Python `except: pass` inside a test body silently swallowing assertion or runtime failures (while permitting `finally {}` cleanup).
4. `TRIVIAL_EMPTY_TEST`: empty test body with zero executable statements (`() => {}`, `pass`, `...`, `{}`).
5. `NO_SUT_COUPLING_TEST`: test case whose assertions evaluate only local literals/constants without referencing any imported/external SUT symbol, helper, CLI, filesystem, or runtime call.

## Boundaries

Covers `[FAIL-1 -> PRE-1]` on `UC-099-AST-ANTI-VACUOUS-TEST-GATE`, `TR-099-FAIL` (`TQV-ANALYZING -> TQV-FAILED`), and `FR-099-AST-ANTI-VACUOUS-TEST-GATE-001`.

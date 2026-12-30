---
id: LC-099-TEST-QUALITY-VERIFICATION-LIFECYCLE
type: domain-lifecycle
title: Polyglot AST Anti-Vacuous Test Quality Verification Lifecycle (Gate 16)
status: draft
subject: TERM-099-AST-ANTI-VACUOUS-TEST-GATE
states:
  - id: TQV-PENDING
    title: Test Quality Verification Requested
    initial: true
  - id: TQV-ANALYZING
    title: Analyzing Polyglot Test Cases via TS/JS ts-morph AST and Structural Scanners
  - id: TQV-VERIFIED
    title: All Polyglot Test Cases Verified Free of Vacuous Test Defects
    terminal: true
  - id: TQV-FAILED
    title: Vacuous or Useless Test Defect Detected (Fail-Closed)
    terminal: true
transitions:
  - id: TR-099-START
    title: Begin Polyglot Anti-Vacuous Test Quality Analysis (Gate 16)
    from:
      - TQV-PENDING
    to: TQV-ANALYZING
    trigger: Dedicated Gate 16 (aisdlc verify test-quality, pnpm run verify:test-quality, or MCP verify_test_quality, standalone or orchestrated via aisdlc verify all, aisdlc check, or MCP verify full profile) is invoked on a repository
  - id: TR-099-PASS
    title: Pass Gate 16 Polyglot Anti-Vacuous Test Quality Verification
    from:
      - TQV-ANALYZING
    to: TQV-VERIFIED
    trigger: Every discovered test case across TypeScript/JavaScript (ts-morph AST) and Python, Go, Rust, C#, and Java (comment- and string-stripped structural scanners) completes analysis with zero TAUTOLOGICAL_ASSERTION, ASSERTIONLESS_TEST, SWALLOWED_EXCEPTION, TRIVIAL_EMPTY_TEST, or NO_SUT_COUPLING_TEST violations while preserving fixture string immunity and finally cleanup exemptions
  - id: TR-099-FAIL
    title: Fail Closed on Vacuous, Tautological, Assertionless, Empty, Swallowed-Exception, or SUT-Decoupled Test
    from:
      - TQV-ANALYZING
    to: TQV-FAILED
    trigger: One or more discovered test cases across TypeScript/JavaScript, Python, Go, Rust, C#, or Java exhibit TAUTOLOGICAL_ASSERTION, ASSERTIONLESS_TEST, SWALLOWED_EXCEPTION, TRIVIAL_EMPTY_TEST, or NO_SUT_COUPLING_TEST
---

## Purpose

Defines the deterministic state machine governing `TERM-099-AST-ANTI-VACUOUS-TEST-GATE` from invocation of dedicated Quality Gate 16 (`aisdlc verify test-quality` / `pnpm run verify:test-quality` / MCP `verify_test_quality`, standalone or orchestrated via `aisdlc verify all`, `aisdlc check`, or MCP `verify({ profile: "full" })`) through polyglot static analysis across 6 language ecosystems to a terminal pass or fail-closed verdict.

## Invariants

Every non-terminal state (`TQV-PENDING`, `TQV-ANALYZING`) has a directed path to a terminal state (`TQV-VERIFIED` or `TQV-FAILED`). TypeScript/JavaScript test cases (`it`, `test`, `it.each`, `test.each`) MUST be inspected via native `ts-morph` AST so vacuous patterns inside string or template-literal fixtures never trigger false positives. Python (`def test_*`), Go (`func Test*`), Rust (`#[test] fn *`), C# (`[Fact]`/`[Theory]`/`[Test]`), and Java (`@Test`) test functions/methods MUST have comments and string literals stripped before structural inspection. Cleanup blocks in `finally {}` MUST NOT be classified as `SWALLOWED_EXCEPTION`. Any violation in any of the 5 defect classes (`TAUTOLOGICAL_ASSERTION`, `ASSERTIONLESS_TEST`, `SWALLOWED_EXCEPTION`, `TRIVIAL_EMPTY_TEST`, `NO_SUT_COUPLING_TEST`) transitions deterministically to `TQV-FAILED` with zero silent bypasses.

## State Semantics

- `TQV-PENDING`: initial state prior to executing Gate 16 (`aisdlc verify test-quality`, `pnpm run verify:test-quality`, MCP `verify_test_quality`, or composite orchestration via `aisdlc verify all`, `aisdlc check`, or MCP `verify({ profile: "full" })`).
- `TQV-ANALYZING`: active state in which Gate 16 discovers test files across TypeScript/JavaScript, Python, Go, Rust, C#, and Java and statically inspects each test case for `TAUTOLOGICAL_ASSERTION`, `ASSERTIONLESS_TEST`, `SWALLOWED_EXCEPTION`, `TRIVIAL_EMPTY_TEST`, and `NO_SUT_COUPLING_TEST`.
- [TQV-VERIFIED -> NOMINAL]
- [TQV-FAILED -> FAIL]

## Transition Semantics

- `TR-099-START`: `TQV-PENDING -> TQV-ANALYZING` when Gate 16 starts standalone or via `aisdlc verify all`, `aisdlc check`, or MCP `verify({ profile: "full" })`.
- `TR-099-PASS`: `TQV-ANALYZING -> TQV-VERIFIED` when all discovered test cases across all 6 language ecosystems contain zero violations across the 5 defect classes.
- `TR-099-FAIL`: `TQV-ANALYZING -> TQV-FAILED` when one or more test cases trigger `TAUTOLOGICAL_ASSERTION`, `ASSERTIONLESS_TEST`, `SWALLOWED_EXCEPTION`, `TRIVIAL_EMPTY_TEST`, or `NO_SUT_COUPLING_TEST`.

## Boundaries

Applies to dedicated Gate 16 CLI (`aisdlc verify test-quality`, `aisdlc verify all`, `aisdlc check`), `STANDARD_AISDLC_SCRIPTS['verify:test-quality']`, MCP (`verify_test_quality` and `composite-gates.ts` `verify({ profile: "full" })`), AI-SDLC's own test suites, `examples/sentinel-core`, 5-IDE synced specialist directives (`agent-templates.ts`), and v7.1.0 documentation within `BC-AI-SDLC-GOVERNANCE`.

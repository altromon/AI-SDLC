---
id: SB-084-COMPILE-AND-VERIFY-EVIDENCE
type: structured-behaviour
title: Deterministic SB/LC Gherkin Compilation and Fresh Evidence Verification Succeed
status: draft
illustrates:
  - UC-084-GHERKIN-SB-LC-COMPILER
  - BR-084-01-DETERMINISTIC-GHERKIN-AND-EVIDENCE-CONTRACT
covers-transition:
  lifecycle: LC-084-VERIFICATION-EVIDENCE-LIFECYCLE
  transition: TR-VERIFY
given:
  - valid SB-* and active LC-* artifacts with matching polyglot step definitions
  - an emitted reports/verification-evidence.json with fresh raw-LF SHA-256 citation digests
when: aisdlc gherkin extract, aisdlc verify gherkin, and aisdlc verify testing run
then:
  - compiled .feature files are byte-identical with # language en|es and @LC-* @invalid @sneak-path Scenario Outlines
  - verify gherkin reports zero AISDLC005 diagnostics across TypeScript, Python, Go, Rust, and C#
  - verify testing transitions evidence to VERIFIED with zero AISDLC006 or PRODUCT080-PRODUCT081 errors
uses-terms:
  - TERM-084-VERIFICATION-EVIDENCE
  - TERM-084-SNEAK-PATH
---

## Intent

[COVERS: NOMINAL]
Verifies end-to-end deterministic SB/LC Gherkin compilation, zero-undefined polyglot step checks, and fresh `pdac-verification-evidence/v1alpha1` gate approval.

## Boundaries

Covers `TR-VERIFY` (`EMITTED -> VERIFIED`) on `LC-084-VERIFICATION-EVIDENCE-LIFECYCLE`.

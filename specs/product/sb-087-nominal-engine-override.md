---
id: SB-087-NOMINAL-ENGINE-OVERRIDE
type: structured-behaviour
title: Restrict Gate AISDLC007 to a Single Engine with the --engine Override
status: draft
illustrates:
  - UC-087-POLYGLOT-MUTATION-ENGINES
  - BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT
covers-transition:
  lifecycle: LC-087-POLYGLOT-MUTATION-ENGINE-LIFECYCLE
  transition: TR-RESOLVE-ENGINES
given:
  - a workspace in which several stacks are auto-detected
  - a valid report for the pitest engine
when: aisdlc verify mutation --engine pitest is executed
then:
  - only the pitest engine is resolved and evaluated, bypassing stack auto-detection
  - engines that were not selected are neither executed nor ratcheted and their baselines remain unchanged
  - an --engine value outside the supported engine ids is rejected with a non-zero exit code listing the supported ids
uses-terms:
  - TERM-087-MUTATION-ENGINE
---


## Intent

[COVERS: NOMINAL]
Verifies the explicit `--engine <stryker-js|stryker-net|pitest|mutmut|cargo-mutants|gremlins>` override and its precedence over stack auto-detection.

## Boundaries

Covers `TR-RESOLVE-ENGINES` (`ENGINE-RESOLUTION -> REPORT-NORMALIZING`) on `LC-087-POLYGLOT-MUTATION-ENGINE-LIFECYCLE` and `FR-087-02`.

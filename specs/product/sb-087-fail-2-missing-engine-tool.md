---
id: SB-087-FAIL-2-MISSING-ENGINE-TOOL
type: structured-behaviour
title: Fail Closed When the Tool of a Selected Mutation Engine Is Not Installed
status: draft
illustrates:
  - UC-087-POLYGLOT-MUTATION-ENGINES
  - BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT
covers-transition:
  lifecycle: LC-087-POLYGLOT-MUTATION-ENGINE-LIFECYCLE
  transition: TR-FAIL-ENGINE-TOOL-UNAVAILABLE
given:
  - a workspace whose detected or selected engine is cargo-mutants
  - the cargo-mutants tool is not resolvable on the host
when: aisdlc verify mutation --run evaluates gate AISDLC007
then:
  - gate AISDLC007 transitions from ENGINE-RESOLUTION to GATE-BLOCKED with a non-zero exit code without spawning a shell
  - the AISDLC007 diagnostic names the missing engine tool and an installation remediation
  - the engine is never silently skipped or reported as passing
  - aisdlc doctor reports the cargo-mutants engine as unavailable for the Rust stack with the same remediation
uses-terms:
  - TERM-087-MUTATION-ENGINE
---


## Intent

[COVERS: FAIL-2]
Verifies fail-closed behaviour and actionable remediation when a selected engine tool is missing, and the matching `aisdlc doctor` availability report.

## Boundaries

Covers `[FAIL-2 -> PRE-1]` on `UC-087-POLYGLOT-MUTATION-ENGINES`, `TR-FAIL-ENGINE-TOOL-UNAVAILABLE` (`ENGINE-RESOLUTION -> GATE-BLOCKED`), and `FR-087-02`.

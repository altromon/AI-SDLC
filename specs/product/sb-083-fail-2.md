---
id: SB-083-FAIL-2
type: structured-behaviour
title: Reject Mutating Migrate or Recite on Protected Branch
status: active
illustrates:
  - UC-083-PDAC-V03-CORE
given:
  - an active git branch matching main, master, release/*, or detached HEAD
when: aisdlc migrate or aisdlc pdac recite is invoked without dry-run
then:
  - execution aborts with exit code 1 before writing any file
---

## Intent

[COVERS: FAIL-2]
Verifies protected-branch guard on mutating PDaC operations.

## Boundaries

Covers `[FAIL-2 -> PRE-3]` on `UC-083-PDAC-V03-CORE`.

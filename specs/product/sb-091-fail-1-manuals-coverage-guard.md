---
id: SB-091-FAIL-1-MANUALS-COVERAGE-GUARD
type: structured-behaviour
title: Detect Incomplete Manual Coverage, Missing Diagnostic Codes, or Unintended Version Bump Beyond 6.0.0
status: active
illustrates:
  - UC-091-OPERATIONAL-MANUALS-AND-SITE
given:
  - an operational manuals directory missing manuals/man-user-aisdlc.md or manuals/man-prod-aisdlc.md, omitting an active JRN-*, UC-*, CMP-*, or PRODUCT/AISDLC diagnostic code, or a manifest bumped beyond 6.0.0
when: manual coverage verification and release-version checks execute against the repository
then:
  - verifyManuals reports missing or uncovered JRN-*, UC-*, or CMP-* identifiers and fails 100% Operational Manuals coverage
  - the dashboard Operational Manuals tab reflects the coverage gap rather than reporting 100%
  - version consistency verification flags any manifest drift away from 6.0.0
---



## Intent

[COVERS: FAIL-1]
Verifies that missing operational manuals, uncovered active `JRN-*`/`UC-*`/`CMP-*` or `PRODUCT001`-`113`/`AISDLC001`-`008` catalog entries, or unintended version bumps beyond `6.0.0` are deterministically caught by verification.

## Boundaries

Covers `[FAIL-1 -> PRE-1]` and `[PRE-2]` on `UC-091-OPERATIONAL-MANUALS-AND-SITE`.

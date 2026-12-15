---
id: TERM-086-MUTATION-SCORE-BASELINE
type: domain-term
title: Mutation Score Baseline
status: draft
defined-in: BC-AI-SDLC-GOVERNANCE
---


## Definition

The persisted reference mutation testing score and mutant summary stored alongside existing AST quality violations inside `quality-baseline.json`, used by gate `AISDLC007` under `ratchet_mode: true` in `quality-policy.yaml` to ensure mutation test effectiveness never regresses below the established floor.

## Distinguish From

Differs from line or branch code coverage percentages (which measure execution without verifying assertion strength) and from the AST `violations[]` array in `quality-baseline.json` (which tracks static complexity and unit-test presence rather than mutant kill ratios).

## Usage

Read during `aisdlc verify mutation` and `aisdlc verify all` (`AISDLC007`) to detect score regressions, and updated explicitly via `aisdlc verify mutation --update-baseline` without altering pre-existing AST violation records.

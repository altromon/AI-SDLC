---
id: TERM-087-PER-ENGINE-MUTATION-BASELINE
type: domain-term
title: Per-Engine Mutation Score Baseline
status: draft
defined-in: BC-AI-SDLC-GOVERNANCE
---


## Definition

The persisted reference mutation score and normalized mutant summary recorded independently for each `TERM-087-MUTATION-ENGINE` under `mutation.engines.<engine>` in `quality-baseline.json`, against which gate `AISDLC007` ratchets that engine's current score.

## Distinguish From

Differs from the single aggregate `TERM-086-MUTATION-SCORE-BASELINE` (legacy top-level `mutation` block written by CHG-086 for Stryker only), which remains valid and is interpreted as the `stryker-js` baseline when no `mutation.engines.stryker-js` entry exists. Scores of different engines are never averaged or compared with each other.

## Usage

Read by `aisdlc verify mutation` and `aisdlc verify all` (`AISDLC007`) to block when any engine regresses below its own baseline, and written per evaluated engine by `aisdlc verify mutation --update-baseline` without altering AST violation records or the baselines of engines that were not evaluated.

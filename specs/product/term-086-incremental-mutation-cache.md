---
id: TERM-086-INCREMENTAL-MUTATION-CACHE
type: domain-term
title: Incremental Mutation Cache
status: draft
defined-in: BC-AI-SDLC-GOVERNANCE
---


## Definition

The Stryker incremental state file persisted between runs and cached across CI pull request builds so that `--incremental` mutation testing re-evaluates only mutants affected by changed source or test files across `packages/core`, `packages/cli`, and `packages/mcp`.

## Distinguish From

Differs from a full mutation run (executed on `main` and `release/*` branches without relying on prior mutant outcomes) and from `TERM-086-MUTATION-SCORE-BASELINE` (which is a committed governance floor in `quality-baseline.json` rather than an ephemeral execution cache).

## Usage

Consumed by `aisdlc verify mutation --incremental` locally and restored/saved by `.github/workflows/ci.yml` on pull request workflows to keep blocking mutation gate execution fast.

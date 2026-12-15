---
id: TERM-084-VERIFICATION-EVIDENCE
type: domain-term
title: PDaC Verification Evidence Record
status: draft
defined-in: BC-AI-SDLC-GOVERNANCE
---

## Definition

A deterministic JSON attestation file emitted to `reports/verification-evidence.json` conforming to `schemas/product/verification-evidence.schema.json` (`format: "pdac-verification-evidence/v1alpha1"`), recording BDD execution outcomes (`passed`, `failed`, `inconclusive`) paired with raw-LF SHA-256 `citations[]` to the verified product artifacts (`FR-*`, `QR-*`, `CON-*`, `SB-*`).

## Distinguish From

Differs from legacy Cucumber JSON reports (`reports/cucumber-report.json`) or attestation sidecars that lack `pdac-verification-evidence/v1alpha1` schema validation and raw-LF citation freshness checks (`PRODUCT080`–`PRODUCT081`, `AISDLC006`).

## Usage

Emitted by `bdd-runner.ts` during root and example BDD runs (`pnpm run test:bdd`) and validated by `verify testing` and `verify pdac` (`AISDLC006`, `PRODUCT080`–`PRODUCT081`).

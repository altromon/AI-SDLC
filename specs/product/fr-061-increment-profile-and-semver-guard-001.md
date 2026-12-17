---
id: FR-061-INCREMENT-PROFILE-AND-SEMVER-GUARD-001
type: functional-requirement
title: "increment-profile-semver-and-sdd-guard"
status: active
derived-from:
  - UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD
verification:
  - scenario-ref: SB-061-NOMINAL-INCREMENT-PROFILE-AND-SEMVER-GUARD
  - scenario-ref: SB-061-FAIL-1-INCREMENT-PROFILE-AND-SEMVER-GUARD
uses-terms:
  - TERM-061-INCREMENT-PROFILE-AND-SEMVER-GUARD
---

## Requisito

increment-profile-semver-and-sdd-guard

## Justificación

Formaliza `UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.

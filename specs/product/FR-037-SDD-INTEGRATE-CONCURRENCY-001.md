---
id: FR-037-SDD-INTEGRATE-CONCURRENCY-001
type: functional-requirement
title: "sdd-integrate-concurrency-and-retry"
status: active
derived-from:
  - UC-037-SDD-INTEGRATE-CONCURRENCY
verification:
  - scenario-ref: SB-037-NOMINAL-SDD-INTEGRATE-CONCURRENCY
  - scenario-ref: SB-037-FAIL-1-SDD-INTEGRATE-CONCURRENCY
uses-terms:
  - TERM-037-SDD-INTEGRATE-CONCURRENCY
---

## Requisito

El flujo de integración SDD (`aisdlc sdd integrate` / `sdd_integrate`) DEBE serializar operaciones concurrentes sobre ramas protegidas y aplicar reintentos con exponential backoff ante bloqueos transitorios de índice Git.

## Justificación

Formaliza `UC-037-SDD-INTEGRATE-CONCURRENCY` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.

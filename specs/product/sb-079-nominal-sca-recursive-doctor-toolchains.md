---
id: SB-079-NOMINAL-SCA-RECURSIVE-DOCTOR-TOOLCHAINS
type: structured-behaviour
title: "Ejecución nominal conforme de Recursive Multi-Ecosystem SCA Scanning and Stack-Aware Doctor Toolchains"
status: active
illustrates:
  - UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS
covers-transition:
  lifecycle: LC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS-LIFECYCLE
  transition: TR-079-PASS
given:
  - "un repositorio y entorno conformes para UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS"
when: "se ejecuta UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS con entradas y artefactos conformes"
then:
  - "la operación completa exitosamente y alcanza el estado conforme"
uses-terms:
  - TERM-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS
---

## Intención

[COVERS: NOMINAL]
Verifica el flujo nominal de `UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS` y `FR-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS-001`.

## Límites

Cubre `TR-079-PASS` (`STATE-079-EVALUATING -> STATE-079-COMPLETED`) en `LC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS-LIFECYCLE`.

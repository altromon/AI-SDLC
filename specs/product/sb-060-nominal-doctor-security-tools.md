---
id: SB-060-NOMINAL-DOCTOR-SECURITY-TOOLS
type: structured-behaviour
title: "Ejecución nominal conforme de Diagnóstico de herramientas opcionales de seguridad (semgrep, trivy, gitleaks) en aisdlc doctor"
status: active
illustrates:
  - UC-060-DOCTOR-SECURITY-TOOLS
covers-transition:
  lifecycle: LC-060-DOCTOR-SECURITY-TOOLS-LIFECYCLE
  transition: TR-060-PASS
given:
  - "un repositorio y entorno conformes para UC-060-DOCTOR-SECURITY-TOOLS"
when: "se ejecuta UC-060-DOCTOR-SECURITY-TOOLS con entradas y artefactos conformes"
then:
  - "la operación completa exitosamente y alcanza el estado conforme"
uses-terms:
  - TERM-060-DOCTOR-SECURITY-TOOLS
---

## Intención

[COVERS: NOMINAL]
Verifica el flujo nominal de `UC-060-DOCTOR-SECURITY-TOOLS` y `FR-060-DOCTOR-SECURITY-TOOLS-001`.

## Límites

Cubre `TR-060-PASS` (`STATE-060-EVALUATING -> STATE-060-COMPLETED`) en `LC-060-DOCTOR-SECURITY-TOOLS-LIFECYCLE`.

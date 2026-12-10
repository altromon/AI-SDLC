---
id: SB-051-NOMINAL-REGULATORY-COMPLIANCE-BUNDLE
type: structured-behaviour
title: "Ejecución nominal conforme de Generación del paquete de evidencia de cumplimiento normativo (EU AI Act, ISO/IEC 42001, NIST SSDF)"
status: active
illustrates:
  - UC-051-REGULATORY-COMPLIANCE-BUNDLE
covers-transition:
  lifecycle: LC-051-REGULATORY-COMPLIANCE-BUNDLE-LIFECYCLE
  transition: TR-051-PASS
given:
  - "un repositorio y entorno conformes para UC-051-REGULATORY-COMPLIANCE-BUNDLE"
when: "se ejecuta UC-051-REGULATORY-COMPLIANCE-BUNDLE con entradas y artefactos conformes"
then:
  - "la operación completa exitosamente y alcanza el estado conforme"
uses-terms:
  - TERM-051-REGULATORY-COMPLIANCE-BUNDLE
---

## Intención

[COVERS: NOMINAL]
Verifica el flujo nominal de `UC-051-REGULATORY-COMPLIANCE-BUNDLE` y `FR-051-REGULATORY-COMPLIANCE-BUNDLE-001`.

## Límites

Cubre `TR-051-PASS` (`STATE-051-EVALUATING -> STATE-051-COMPLETED`) en `LC-051-REGULATORY-COMPLIANCE-BUNDLE-LIFECYCLE`.

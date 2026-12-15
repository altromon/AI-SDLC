---
id: SB-040-FAIL-1-RELEASE-SUPPLY-CHAIN-PROVENANCE
type: structured-behaviour
title: Intento de publicación en npm sin flag de procedencia o sin permisos OIDC
status: active
illustrates:
  - UC-040-RELEASE-SUPPLY-CHAIN-PROVENANCE
covers-transition:
  lifecycle: LC-040-RELEASE-SUPPLY-CHAIN-PROVENANCE-LIFECYCLE
  transition: TR-040-FAIL
given:
  - "una configuración de pipeline donde se omite \"--provenance\" o falta el permiso \"id-token: write\""
when: "se ejecuta la auditoría estricta de Supply Chain Security"
then:
  - "la validación detecta incumplimiento de procedencia"
  - "se marca la configuración como no conforme con el estándar AI-SDLC"
uses-terms:
  - TERM-040-RELEASE-SUPPLY-CHAIN-PROVENANCE
---

## Intención

[COVERS: FAIL-1 | PRE-1]
Verifica la detección y rechazo determinista ante condiciones de fallo en `UC-040-RELEASE-SUPPLY-CHAIN-PROVENANCE` y `FR-040-RELEASE-SUPPLY-CHAIN-PROVENANCE-001`.

## Límites

Cubre `TR-040-FAIL` (`STATE-040-EVALUATING -> STATE-040-FAILED`) en `LC-040-RELEASE-SUPPLY-CHAIN-PROVENANCE-LIFECYCLE`.

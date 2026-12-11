---
id: SB-040-NOMINAL-RELEASE-SUPPLY-CHAIN-PROVENANCE
type: structured-behaviour
title: El workflow de release contiene procedencia npm y steps de firma Sigstore y atestación SLSA
status: active
illustrates:
  - UC-040-RELEASE-SUPPLY-CHAIN-PROVENANCE
covers-transition:
  lifecycle: LC-040-RELEASE-SUPPLY-CHAIN-PROVENANCE-LIFECYCLE
  transition: TR-040-PASS
given:
  - "el archivo de workflow de GitHub Actions \".github/workflows/release.yml\""
when: "se audita la configuración de permisos y publicación"
then:
  - "contiene el permiso \"id-token: write\" y \"attestations: write\""
  - "el comando de publicación de changesets incluye \"--provenance\""
  - "incluye la instalación de Cosign con \"sigstore/cosign-installer\""
  - "incluye la acción de atestación de procedencia SLSA \"actions/attest-build-provenance\""
uses-terms:
  - TERM-040-RELEASE-SUPPLY-CHAIN-PROVENANCE
---

## Intención

[COVERS: NOMINAL]
Verifica el flujo nominal de `UC-040-RELEASE-SUPPLY-CHAIN-PROVENANCE` y `FR-040-RELEASE-SUPPLY-CHAIN-PROVENANCE-001`.

## Límites

Cubre `TR-040-PASS` (`STATE-040-EVALUATING -> STATE-040-COMPLETED`) en `LC-040-RELEASE-SUPPLY-CHAIN-PROVENANCE-LIFECYCLE`.

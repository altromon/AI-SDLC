---
id: FR-040-RELEASE-SUPPLY-CHAIN-PROVENANCE-001
type: functional-requirement
title: Procedencia npm, Firma Sigstore/Cosign y Atestación SLSA en Pipeline de Release
status: active
derived-from:
  - UC-040-RELEASE-SUPPLY-CHAIN-PROVENANCE
verification:
  - scenario-ref: SB-040-NOMINAL-RELEASE-SUPPLY-CHAIN-PROVENANCE
  - scenario-ref: SB-040-FAIL-1-RELEASE-SUPPLY-CHAIN-PROVENANCE
uses-terms:
  - TERM-040-RELEASE-SUPPLY-CHAIN-PROVENANCE
---

## Requisito

El pipeline de release y la documentación operativa DEBEN implementar y verificar la integridad de la cadena de suministro según los siguientes requisitos:
1. **Procedencia en npm**: El comando de publicación de changesets en `.github/workflows/release.yml` DEBE incluir el parámetro `--provenance` para vincular criptográficamente el paquete con el repositorio y commit fuente en el registro oficial de npm.
2. **Permisos OIDC y Atestaciones**: El workflow de release DEBE declarar los permisos `id-token: write` y `attestations: write` para autorizar la emisión de tokens OIDC y atestaciones criptográficas de GitHub.
3. **Instalación y Firma Sigstore/Cosign**: El job de release DEBE integrar `sigstore/cosign-installer` y ejecutar firma de artefactos en modo sin clave (keyless) mediante identidad OIDC efímera.
4. **Generación de Atestaciones SLSA**: El workflow DEBE generar o declarar la atestación de procedencia de compilación SLSA v1.0 para los paquetes distribuidos.
5. **Verificación Documentada en Manual de Producción**: La plantilla `templates/manuals/production-manual.template.md` (y sus fuentes inicializadoras) DEBE documentar de manera determinista los procedimientos y comandos exactos de verificación (`cosign verify-blob` y `gh attestation verify`).

---

## Justificación

Formaliza `UC-040-RELEASE-SUPPLY-CHAIN-PROVENANCE` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.

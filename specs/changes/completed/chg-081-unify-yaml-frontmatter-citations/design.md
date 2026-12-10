---
id: DSG-CHG-081-UNIFY-YAML-FRONTMATTER-CITATIONS
type: spec-design
change-id: CHG-081-UNIFY-YAML-FRONTMATTER-CITATIONS
title: "Diseño Técnico: Unify YAML Frontmatter Citations"
version: "1.0.0"
schema-version: "1.0"
handoff: "HOF-CHG-081-UNIFY-YAML-FRONTMATTER-CITATIONS"
architecture-component: "CMP-081-UNIFY-YAML-FRONTMATTER-CITATIONS"
enclave: "SEC-ENC-DMZ"
status: proposed
contracts:
  - "extractCitations"
  - "updateCitationsInContent"
  - "isCodeFenceLine"
  - "processCitationBlockLine"
citations:
  - id: UC-081-UNIFY-YAML-FRONTMATTER-CITATIONS
    digest: sha256:fb5ad6eb19405319cc387d270f0d76310a7be1f0290b0d27016beca0822e1aeb
    comment: Citación de use-case (Unify Upstream Cryptographic Citations into YAML Frontmatter)
  - id: FR-081-UNIFY-YAML-FRONTMATTER-CITATIONS-001
    digest: sha256:4bf9281b79458d680ecf1b01e555fcd013de29160b930c8e3cfec188618c9970
    comment: Requerimiento derivado de UC-081-UNIFY-YAML-FRONTMATTER-CITATIONS
pdac-scope: cited
---

# Diseño Técnico: CHG-081-UNIFY-YAML-FRONTMATTER-CITATIONS

## 1. Mapeo Arquitectónico y Enclave Zero Trust
Materializa `CMP-081-UNIFY-YAML-FRONTMATTER-CITATIONS` dentro de `CMP-CORE` (`@aisdlc/core`) en el enclave `SEC-ENC-DMZ`, siguiendo `ADR-081-YAML-FRONTMATTER-CITATIONS`.

## 2. Contratos de Datos e Interfaces
- **JSON Schema (`schemas/requirement.schema.json`, `schemas/component.schema.json`, etc.)**:
  - Propiedad `citations`: `type: array`, `items: { type: object, required: ["id", "digest"], properties: { id: { type: string }, digest: { type: string, pattern: "^sha256:[0-9a-f]{64}$" }, comment: { type: string } } }`.
- **Templates (`templates/product/functional-requirement.template.md`, `templates/architecture/component.template.md`, etc.)**:
  - Emiten `citations:` en YAML frontmatter y omiten `> **Upstream Citation**:`.
- **PDaC Graph (`packages/core/src/verifiers/pdac-graph.ts`)**:
  - `extractCitations(content, sourceFile)`: extrae citaciones exclusivamente del bloque YAML frontmatter `citations:`.
  - `updateCitationsInContent(content, baselineMap, sourceFile, details)`: actualiza digests exclusivamente en el bloque YAML frontmatter `citations:`.

## 3. Protocolos de Manejo de Errores y Mitigación
- Digests malformados o archivos upstream inexistentes en YAML `citations:` reportan errores estructurados de trazabilidad PDaC sin lanzar excepciones no controladas.

## 4. Conformidad con la Política de Licencias (`license-policy.yaml`)
Sin nuevas dependencias externas.

## 5. Historial de Revisiones

| Versión | Fecha | Autor | Descripción del Cambio | Referencia |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-11-28 | agent-system-architect | Diseño técnico completo para CHG-081 | CHG-081-UNIFY-YAML-FRONTMATTER-CITATIONS |

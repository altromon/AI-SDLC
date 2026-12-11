---
id: CHG-042-BOUNDED-CONTEXTS-AND-DOCS
type: spec-change-proposal
title: "bounded-contexts-and-docs"
status: draft
author: "agent-product-analyst / human-dev"
citations:
  - id: UC-042-BOUNDED-CONTEXTS-AND-DOCS
    digest: sha256:405486c0811bb1cd30e550f99086f29c02db601cbe563cc3446cb347ad21207c
    comment: Citación de use-case
  - id: FR-042-BOUNDED-CONTEXTS-AND-DOCS-001
    digest: sha256:953f31df512250f0211ca0a4b8cbe0254a43a9c9e16e7023a58074691a580e8b
    comment: Citación de requirement
pdac-scope: cited
---

# Propuesta de Cambio: CHG-042-BOUNDED-CONTEXTS-AND-DOCS

## 1. Motivación y Alcance
Esta propuesta formaliza los límites de subdominio mediante la instanciación de los Bounded Contexts canónicos activos de AI-SDLC en `product/bounded-contexts/` (`BC-AI-SDLC-GOVERNANCE`, `BC-OPERATOR-INTERFACE`, `BC-AGENT-INTERFACE`), incorpora su visualización y aristas en el Dashboard Cytoscape, define su esquema institucional (`bounded-context.schema.json`) y sincroniza exhaustivamente los READMEs del proyecto (`README.md`, `packages/cli/README.md`, `packages/core/README.md`).

## 2. Dependencias Externas Evaluadas
- Ninguna dependencia adicional.

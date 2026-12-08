---
id: CHG-042-BOUNDED-CONTEXTS-AND-DOCS
type: spec-change-proposal
title: "bounded-contexts-and-docs"
status: draft
author: "agent-product-analyst / human-dev"
citations:
  - id: UC-042-BOUNDED-CONTEXTS-AND-DOCS
    digest: sha256:c796a64d1ff31c26563954f0975dcaf173807944c0afabaa5570139fbe714413
    comment: Citación de use-case
  - id: FR-042-BOUNDED-CONTEXTS-AND-DOCS-001
    digest: sha256:9e6ab1adb4febad292593cbc98d7f5fc1ede0a81c3eadf0eb180d694f6e6638d
    comment: Citación de requirement
---

# Propuesta de Cambio: CHG-042-BOUNDED-CONTEXTS-AND-DOCS

## 1. Motivación y Alcance
Esta propuesta formaliza los límites de subdominio mediante la instanciación de los Bounded Contexts canónicos activos de AI-SDLC en `product/bounded-contexts/` (`BC-AI-SDLC-GOVERNANCE`, `BC-OPERATOR-INTERFACE`, `BC-AGENT-INTERFACE`), incorpora su visualización y aristas en el Dashboard Cytoscape, define su esquema institucional (`bounded-context.schema.json`) y sincroniza exhaustivamente los READMEs del proyecto (`README.md`, `packages/cli/README.md`, `packages/core/README.md`).

## 2. Dependencias Externas Evaluadas
- Ninguna dependencia adicional.

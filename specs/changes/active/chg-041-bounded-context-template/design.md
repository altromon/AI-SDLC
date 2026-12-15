---
id: DSN-CHG-041-BOUNDED-CONTEXT-TEMPLATE
type: design-delta
title: "bounded-context-template"
version: 1.0.0
schema-version: "1.0"
status: draft
change-id: CHG-041-BOUNDED-CONTEXT-TEMPLATE
citations:
  - id: FR-041-BOUNDED-CONTEXT-TEMPLATE-001
    digest: sha256:cbc8767bc26afb2dfef700d6e43bd26b3a504a0f2bcca36aef9535a62b69360e
    comment: Citación de requirement
pdac-scope: cited
---

# Diseño de Implementación: CHG-041-BOUNDED-CONTEXT-TEMPLATE

## 1. Estructura de Artefactos de Producto
```mermaid
graph TD
    BC["Bounded Context (BC-*)"] --> Term["Términos Ubicuos (TERM-*)"]
    BC --> UC["Casos de Uso (UC-*)"]
    BC --> CMP["Componentes (CMP-*)"]
    BC --> BR["Reglas de Negocio (BR-*)"]
```

## 2. Alineación con el Ciclo de Scaffolding
- Durante `initProject`, la colección `STARTER_BASE_TEMPLATES` se itera y escribe deterministamente en el sistema de archivos del usuario.
- La incorporación de `bounded-context.template.md` completa la suite de modelado DDD (`product/`).

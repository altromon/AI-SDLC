---
id: FR-041-BOUNDED-CONTEXT-TEMPLATE-001
type: functional-requirement
title: "Plantilla Canónica de Bounded Context (BC-*) en el Motor de Scaffolding"
status: active
derived-from:
  - UC-041-BOUNDED-CONTEXT-TEMPLATE
verification:
  - scenario-ref: SB-041-NOMINAL-BOUNDED-CONTEXT-TEMPLATE
  - scenario-ref: SB-041-FAIL-1-BOUNDED-CONTEXT-TEMPLATE
uses-terms:
  - TERM-041-BOUNDED-CONTEXT-TEMPLATE
---

## Requisito

El sistema DEBE proveer la plantilla canónica de Bounded Context en la capa de producto:
1. **Archivo de Plantilla**: DEBE existir `templates/product/bounded-context.template.md` con identificador canónico `BC-NAME-001`, tipo `bounded-context`, y secciones completas para clasificación estratégica (tipo de dominio, etapa evolutiva), términos de lenguaje ubicuo (`TERM-*`), mapa de contextos (upstream, downstream, patrones de integración) y componentes arquitecturales (`CMP-*`).
2. **Registro en Starter Templates**: La plantilla DEBE estar embebida y exportada en `@aisdlc/core` dentro de `STARTER_BASE_TEMPLATES` para que los proyectos inicializados mediante `initProject` o `aisdlc init` dispongan automáticamente del archivo.
3. **Validación de Scaffolding**: La batería de pruebas de inicialización DEBE verificar que `templates/product/bounded-context.template.md` se genera de forma determinista y sin errores de sintaxis en el directorio de destino.

---

## Justificación

Formaliza `UC-041-BOUNDED-CONTEXT-TEMPLATE` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.

---
id: FR-042-BOUNDED-CONTEXTS-AND-DOCS-001
type: functional-requirement
title: Bounded Contexts Activos en PDaC y Sincronización de READMEs
status: active
derived-from:
  - UC-042-BOUNDED-CONTEXTS-AND-DOCS
verification:
  - scenario-ref: SB-042-NOMINAL-BOUNDED-CONTEXTS-AND-DOCS
  - scenario-ref: SB-042-FAIL-1-BOUNDED-CONTEXTS-AND-DOCS
uses-terms:
  - TERM-042-BOUNDED-CONTEXTS-AND-DOCS
---

## Requisito

El sistema DEBE incorporar los Bounded Contexts activos y la documentación actualizada:
1. **Bounded Contexts Activos en PDaC**: DEBEN existir en `product/bounded-contexts/` los artefactos canónicos `BC-AI-SDLC-GOVERNANCE.md`, `BC-OPERATOR-INTERFACE.md` y `BC-AGENT-INTERFACE.md` conformes con `bounded-context.schema.json`.
2. **Visualización y Conectores en Dashboard**: El motor `dashboard-graph.ts` DEBE clasificar `BC-*` en la capa `product` y trazar aristas (`encompasses`) hacia los componentes correspondientes (`CMP-CORE`, `CMP-CLI`, `CMP-MCP-SERVER`).
3. **Sincronización de Documentación de Usuario (READMEs)**:
   - `README.md` (raíz): Documentación de supresiones auditadas (`// nosec:`), detección de vulnerabilidades CVE/GHSA en SCA (`--vuln`), firma y procedencia de releases (Cosign/SLSA) y catálogo de 38 plantillas base.
   - `packages/cli/README.md`: Banderas `--vuln` en `aisdlc verify licenses` y mención de plantilla Bounded Context en `aisdlc init`.
   - `packages/core/README.md`: API de supresiones auditadas y escaneo de vulnerabilidades.

---

## Justificación

Formaliza `UC-042-BOUNDED-CONTEXTS-AND-DOCS` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.

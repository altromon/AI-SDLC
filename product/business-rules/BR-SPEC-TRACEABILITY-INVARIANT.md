---
id: BR-SPEC-TRACEABILITY-INVARIANT
type: business-rule
title: Invariante de Trazabilidad Estricta entre Requisitos, Arquitectura y Pruebas
status: active
---

# BR-SPEC-TRACEABILITY-INVARIANT: Invariante de Trazabilidad Estricta

## 1. Declaración de la Regla
Todo artefacto de software generado o modificado por agentes autónomos debe mantener trazabilidad bidireccional estricta (100%) a través de la matriz PDaC (Product -> Design -> Architecture -> Code/Test).

## 2. Nivel de Aplicación
- **strict-invariant:** Ningún PR o entrega puede superar el Quality Gate de AI-SDLC si existe un elemento con estado `DRIFT` o sin cobertura de pruebas automatizadas asociada.

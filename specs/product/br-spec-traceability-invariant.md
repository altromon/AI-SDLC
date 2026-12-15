---
id: BR-SPEC-TRACEABILITY-INVARIANT
type: business-rule
title: Invariante de Trazabilidad Estricta entre Requisitos, Arquitectura y Pruebas
status: active
applies-to:
  - BC-AI-SDLC-GOVERNANCE
---

# BR-SPEC-TRACEABILITY-INVARIANT: Invariante de Trazabilidad Estricta

## Regla

Todo artefacto de software generado o modificado por agentes autónomos debe mantener trazabilidad bidireccional estricta (100%) a través de la matriz PDaC (`Product -> Design -> Architecture -> Code/Test`). Ningún PR o entrega puede superar el Quality Gate de AI-SDLC si existe un elemento con estado `DRIFT` o sin cobertura de pruebas automatizadas asociada.

## Justificación

Garantiza que ninguna implementación ni cambio normativo quede huérfano sin especificación upstream ni verificación ejecutable downstream.

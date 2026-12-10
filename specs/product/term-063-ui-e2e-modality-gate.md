---
id: TERM-063-UI-E2E-MODALITY-GATE
type: domain-term
title: Gate de Modalidad UI/E2E con Firma de Driver Real
status: draft
defined-in: BC-AI-SDLC-GOVERNANCE
---

## Definición

Regla determinista del Quality Gate (`require_ui_component_tests: true` por defecto en memoria) que clasifica componentes UI en cuatro modalidades (`web`, `desktop`, `console`, `mobile`) y exige que cada prueba UI/E2E contenga tanto el nombre del componente como una firma verificable de driver o arnés real de su modalidad tras eliminar comentarios.

## Diferenciar De

Se distingue de las pruebas unitarias de lógica pura y de los archivos stub en `tests/e2e/` que solo mencionan el nombre del componente en la ruta o en comentarios sin invocar un driver E2E real.

## Uso

Evaluado por `auditUiComponents()` e `isUiComponentTested()` durante `verifyQualityGate()` para bloquear componentes sin cobertura E2E auténtica en modo `STRICT`.

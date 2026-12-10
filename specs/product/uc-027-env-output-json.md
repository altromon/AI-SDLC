---
id: UC-027-ENV-OUTPUT-JSON
type: use-case
title: Control de Formato JSON por Variables de Entorno
status: active
primary-actor: ACT-AI-AGENT
supporting-actors:
  - ACT-HUMAN-ENGINEER
uses-terms:
  - TERM-027-ENV-OUTPUT-JSON
---

# UC-027-ENV-OUTPUT-JSON: Control de Formato JSON por Variables de Entorno

## Resumen

As a ACT-AI-AGENT
I want Permitir a entornos automatizados y subagentes forzar la salida JSON globalmente en todos los subcomandos de la CLI mediante las variables de entorno `AISDLC_OUTPUT=json` o `AISDLC_FORMAT=json`, sin requerir especificar flags manuales en cada invocación.
To garantizar trazabilidad y cumplimiento determinista en AI-SDLC.

## Precondiciones

- `[PRE-1]` La CLI se ejecuta dentro de un subproceso o terminal donde una variable de entorno de formato está declarada.

## Flujo Principal

1. El entorno del agente o pipeline define `AISDLC_OUTPUT=json` o `AISDLC_FORMAT=json`.
2. Se ejecuta cualquier comando de la CLI (`aisdlc verify ...`, `aisdlc report ...`).
3. La CLI detecta la variable y formatea la salida en JSON puro, salvo anulación explícita por flags.

## Condiciones de Fallo

- `[FAIL-1 -> PRE-1]` Si no se cumplen las precondiciones o se detecta una violación determinista, el sistema rechaza la operación con código de salida no-cero (`STATE-027-EVALUATING -> STATE-027-FAILED`).

## Restricciones No Funcionales

- **Determinismo**: Ejecución reproducible y verificable mediante `FR-027-ENV-OUTPUT-JSON-001`.

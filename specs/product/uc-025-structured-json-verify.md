---
id: UC-025-STRUCTURED-JSON-VERIFY
type: use-case
title: Verificación Determinista con Salida Estructurada JSON
status: active
primary-actor: ACT-AI-AGENT
supporting-actors:
  - ACT-HUMAN-ENGINEER
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-025-STRUCTURED-JSON-VERIFY
---

# UC-025-STRUCTURED-JSON-VERIFY: Verificación Determinista con Salida Estructurada JSON

## Resumen

As a ACT-AI-AGENT
I want Permitir que agentes de IA y herramientas automatizadas invoquen comandos de verificación (`aisdlc verify *`) y reciban resultados normalizados en formato JSON sin códigos ANSI, facilitando el parsing determinista del veredicto y las violaciones detectadas.
To garantizar trazabilidad y cumplimiento determinista en AI-SDLC.

## Precondiciones

- `[PRE-1]` El CLI de AI-SDLC está instalado y disponible en el entorno de ejecución.
- `[PRE-2]` El proyecto dispone de artefactos de gobernanza, esquemas o código a evaluar.

## Flujo Principal

1. El agente o pipeline invoca el comando de verificación pasando el flag `--json` (o flag global `-o json`).
2. El motor de verificación evalúa las reglas deterministas correspondientes.
3. El comando emite por salida estándar exclusivamente una estructura JSON válida que contiene el veredicto, conteo de errores y detalles.
4. El proceso finaliza con código de salida adecuado (0 en éxito, 1 en fallo).

## Condiciones de Fallo

- `[FAIL-1 -> PRE-1]` Si no se cumplen las precondiciones o se detecta una violación determinista, el sistema rechaza la operación con código de salida no-cero (`STATE-025-EVALUATING -> STATE-025-FAILED`).

## Restricciones No Funcionales

- **Determinismo**: Ejecución reproducible y verificable mediante `FR-025-STRUCTURED-JSON-VERIFY-001`.

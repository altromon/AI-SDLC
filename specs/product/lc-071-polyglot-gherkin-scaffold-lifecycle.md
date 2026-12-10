---
id: LC-071-POLYGLOT-GHERKIN-SCAFFOLD-LIFECYCLE
type: domain-lifecycle
title: Ciclo de Vida de Generación Segura de Step Definitions Políglotas
status: draft
subject: TERM-071-POLYGLOT-GHERKIN-SCAFFOLD
states:
  - id: FEATURE-PARSING
    title: Analizando Archivos .feature y Lenguaje Objetivo
    initial: true
  - id: TEMPLATE-RENDERING
    title: Renderizando Plantilla RED Determinista con Símbolos Únicos
  - id: STEPS-SCAFFOLDED
    title: Archivos de Pasos RED Válidos y Compilables Generados
    terminal: true
  - id: SCAFFOLD-INPUT-REJECTED
    title: Generación Bloqueada por Archivo .feature o Lenguaje Inválido
    terminal: true
transitions:
  - id: TR-071-SELECT-TEMPLATE
    title: Seleccionar Plantilla Determinista Sin Capturar Stdout de Build
    from:
      - FEATURE-PARSING
    to: TEMPLATE-RENDERING
    trigger: Se parsea un .feature válido para cs, go o rs sin volcar stdout de compilador
  - id: TR-071-EMIT-VALID-STEPS
    title: Emitir Pasos RED con Símbolos Únicos, Regex Segura y panic!()
    from:
      - TEMPLATE-RENDERING
    to: STEPS-SCAFFOLDED
    trigger: renderCsFallback, renderGoFallback y renderRsFallback generan código compilable bajo reglas estrictas
  - id: TR-071-REJECT-INVALID-FEATURE
    title: Rechazar Archivo .feature Inexistente o Inválido
    from:
      - FEATURE-PARSING
    to: SCAFFOLD-INPUT-REJECTED
    trigger: El archivo .feature no existe o carece de escenarios válidos
---

## Propósito

Define la máquina de estados para el scaffolding determinista y compilable de pasos BDD en C#, Go y Rust (`UC-071-GHERKIN-SCAFFOLD-POLYGLOT-FIX`).

## Invariantes

Ningún paso generado contiene `stdout` de compilación, colisiones de símbolos entre múltiples `.feature`, secuencias `\"` inválidas en raw strings Go ni `todo!()` bloqueado por Clippy.

## Semántica de Estados

- `FEATURE-PARSING`: estado inicial al leer archivos `.feature`.
- `TEMPLATE-RENDERING`: estado intermedio donde se parametriza el stem en PascalCase y se escapan metacaracteres.
- [STEPS-SCAFFOLDED -> NOMINAL]
- [SCAFFOLD-INPUT-REJECTED -> FAIL]

## Semántica de Transiciones

- `TR-071-SELECT-TEMPLATE`: `FEATURE-PARSING -> TEMPLATE-RENDERING` evitando usar `stdout` de `dotnet build` o `cargo test`.
- `TR-071-EMIT-VALID-STEPS`: `TEMPLATE-RENDERING -> STEPS-SCAFFOLDED` emitiendo código válido para C#, Go y Rust.
- `TR-071-REJECT-INVALID-FEATURE`: `FEATURE-PARSING -> SCAFFOLD-INPUT-REJECTED` cuando la entrada es inválida.

## Límites

Aplica a `packages/core/src/verifiers/gherkin-scaffold.ts`.

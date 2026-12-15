---
id: UC-071-GHERKIN-SCAFFOLD-POLYGLOT-FIX
type: use-case
title: Corrección de generación determinista, unicidad de símbolos, expresiones regulares Go y compatibilidad Rust en scaffolding BDD políglota
status: draft
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
  - ACT-TECH-LEAD
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-071-POLYGLOT-GHERKIN-SCAFFOLD
---

# UC-071-GHERKIN-SCAFFOLD-POLYGLOT-FIX: Corrección de generación determinista en scaffolding BDD políglota

## Resumen
As a ACT-HUMAN-ENGINEER
I want que `aisdlc gherkin scaffold` genere step definitions `RED` sintácticamente válidas, compilables y sin colisiones de símbolos en C#, Go y Rust
To iniciar el ciclo TDD Red-Green-Refactor sin corrupción por `stdout` de compiladores, sin `CS0101` ni redeclaración Go, sin regex Go inválidas y sin errores de `-D clippy::todo`.

## Precondiciones
- `[PRE-1]` Existen archivos `.feature` válidos extraídos desde especificaciones `specs/` para el generador `packages/core/src/verifiers/gherkin-scaffold.ts`.

## Flujo Principal
1. El usuario o agente ejecuta `aisdlc gherkin scaffold` sobre uno o varios `.feature` para `cs`, `go` o `rs` (`FEATURE-PARSING -> TEMPLATE-RENDERING`).
2. `generateLanguageStepContent` evita capturar `stdout` de `dotnet build` o `cargo test --test cucumber` como código fuente y usa las plantillas deterministas `RED`.
3. `renderCsFallback` emite `public class <FeaturePascalStem>Steps`, `renderGoFallback` emite `func Initialize<FeaturePascalStem>Scenario` con escape seguro de regex y backticks, y `renderRsFallback` emite `panic!("RED: Step not implemented: ...")` (`TEMPLATE-RENDERING -> STEPS-SCAFFOLDED`).

## Condiciones de Fallo
- `[FAIL-1 -> PRE-1]` Si el archivo `.feature` no existe o es inválido, el generador rechaza la entrada sin escribir archivos corruptos (`SCAFFOLD-INPUT-REJECTED`).

## Restricciones No Funcionales
- **Determinismo y Compilabilidad**: Los archivos `RED` cumplen `RUST_CARGO_CONFIG_TOML`, MSBuild estricto y `go vet`/`go test` sin modificar `schemas/`.

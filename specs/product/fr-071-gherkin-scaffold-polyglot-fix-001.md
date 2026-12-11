---
id: FR-071-GHERKIN-SCAFFOLD-POLYGLOT-FIX-001
type: functional-requirement
title: gherkin-scaffold-polyglot-fix
status: draft
derived-from:
  - UC-071-GHERKIN-SCAFFOLD-POLYGLOT-FIX
  - BR-SPEC-TRACEABILITY-INVARIANT
verification:
  - scenario-ref: SB-071-NOMINAL-UNIQUE-POLYGLOT-STEPS
  - scenario-ref: SB-071-FAIL-1-INVALID-FEATURE-INPUT
uses-terms:
  - TERM-071-POLYGLOT-GHERKIN-SCAFFOLD
---

## Requisito
1. `generateLanguageStepContent` en `packages/core/src/verifiers/gherkin-scaffold.ts` NO DEBE escribir `stdout` de `dotnet build` ni de `cargo test --test cucumber` como código de pasos; DEBE usar la plantilla determinista `RED`.
2. `renderCsFallback` DEBE parametrizar la clase como `public class <FeaturePascalStem>Steps` y `renderGoFallback` DEBE parametrizar `func Initialize<FeaturePascalStem>Scenario(ctx *godog.ScenarioContext)` para evitar colisiones entre múltiples `.feature`.
3. `renderGoFallback` DEBE escapar metacaracteres regex y backticks de forma segura (sin `\"` literales en raw strings), y `renderRsFallback` DEBE emitir `panic!("RED: Step not implemented: ...")` en lugar de `todo!()`.

## Justificación
Garantiza que el scaffolding BDD en C#, Go y Rust compile bajo reglas estrictas sin edición manual previa.

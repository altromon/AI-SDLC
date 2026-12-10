---
id: SB-071-NOMINAL-UNIQUE-POLYGLOT-STEPS
type: structured-behaviour
title: Generación de step definitions RED únicas y compilables en C#, Go y Rust
status: draft
illustrates:
  - UC-071-GHERKIN-SCAFFOLD-POLYGLOT-FIX
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-071-POLYGLOT-GHERKIN-SCAFFOLD-LIFECYCLE
  transition: TR-071-EMIT-VALID-STEPS
given:
  - dos archivos .feature válidos con pasos que incluyen metacaracteres regex y backticks
when: aisdlc gherkin scaffold genera step definitions para cs, go y rs
then:
  - C# genera clases únicas <FeaturePascalStem>Steps y Go genera Initialize<FeaturePascalStem>Scenario sin stdout de build
  - Go escapa metacaracteres regex y backticks de forma válida y Rust emite panic! en lugar de todo!
uses-terms:
  - TERM-071-POLYGLOT-GHERKIN-SCAFFOLD
---

## Intención

[COVERS: NOMINAL]
Verifica la unicidad de símbolos multi-feature en C# y Go, el escapado seguro en Go y la compatibilidad estricta con Clippy en Rust.

## Límites

Cubre `TR-071-EMIT-VALID-STEPS` (`TEMPLATE-RENDERING -> STEPS-SCAFFOLDED`) y `FR-071-GHERKIN-SCAFFOLD-POLYGLOT-FIX-001`.

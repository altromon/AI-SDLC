---
id: CHG-071-GHERKIN-SCAFFOLD-POLYGLOT-FIX
type: spec-change-proposal
title: "Gherkin Scaffold Polyglot Compilation and Symbol Fix"
status: draft
author: "agent-system-architect"
citations:
  - id: UC-071-GHERKIN-SCAFFOLD-POLYGLOT-FIX
    digest: sha256:366ade44ab2e754d88b5366bc1c00e31cdb3eb6a0ccb7d0caf0c699ae0e8b499
    comment: Citación de use-case (Corrección de generación determinista, unicidad de símbolos, expresiones regulares Go y compatibilidad Rust en scaffolding BDD políglota)
  - id: FR-071-GHERKIN-SCAFFOLD-POLYGLOT-FIX-001
    digest: sha256:afc3ffe1bcd28d842571ffa7f9c20a6a2049ec9d0ca517a91d77bfa80b7bc2c1
    comment: Requerimiento derivado de UC-071-GHERKIN-SCAFFOLD-POLYGLOT-FIX
  - id: CMP-071-GHERKIN-SCAFFOLD-POLYGLOT-FIX
    digest: sha256:4a20ecee30a36309a3133bedee81751cbdead8b933db621d4c666f305175e0c0
    comment: Componente arquitectónico que materializa las correcciones de scaffolding políglota en C#, Go y Rust
pdac-scope: cited
---

# Propuesta de Cambio: CHG-071-GHERKIN-SCAFFOLD-POLYGLOT-FIX

## 1. Motivación y Alcance
Corregir cuatro defectos de compilación, colisión de símbolos y cumplimiento de reglas estrictas en el motor de scaffolding políglota `packages/core/src/verifiers/gherkin-scaffold.ts` (Issue #228):
1. **Evitar corrupción por `stdout` de compiladores/runners (`cs`, `rs`)**: `dotnet build` y `cargo test --test cucumber` emiten salida de consola y no código de step definitions; `generateLanguageStepContent` debe usar la plantilla determinista `RED` cuando `spec.emitsSourceStdout === false`.
2. **Unicidad de símbolos por `.feature` en C# (`renderCsFallback`) y Go (`renderGoFallback`)**: parametrizar `public class <FeaturePascalStem>Steps` y `func Initialize<FeaturePascalStem>Scenario(ctx *godog.ScenarioContext)` usando el stem en PascalCase del archivo `.feature` para evitar `CS0101` y errores de redeclaración en proyectos multi-feature.
3. **Regex y raw strings válidos en Go (`renderGoFallback`)**: reemplazar `escapeDoubleQuotes` por `escapeRegExp` y un formateador seguro de literales raw con backticks (`formatGoRawRegexLiteral`), evitando `\"` literales y roturas por metacaracteres regex o `` ` ``.
4. **Compatibilidad estricta de Rust (`renderRsFallback`) con CHG-069**: reemplazar `todo!("RED: Step not implemented: ...")` por `panic!("RED: Step not implemented: ...")` para cumplir con `-D clippy::todo` y `-D clippy::assertions_on_constants`.

### Alcance Técnico
- `packages/core/src/types/index.ts`: añadir `emitsSourceStdout?: boolean` a `GherkinGeneratorSpec`.
- `packages/core/src/verifiers/gherkin-scaffold.ts`: actualizar `GHERKIN_GENERATOR_SPECS`, `generateLanguageStepContent`, `renderCsFallback`, `renderGoFallback`, `renderRsFallback` y añadir `featurePascalStem`, `escapeRegExp` y `formatGoRawRegexLiteral`.
- `packages/core/tests/gherkin-scaffold.spec.ts` y `tests/steps/`: pruebas unitarias y de integración multi-feature para `cs`, `go` y `rs`.

## 2. Dependencias Externas Evaluadas
- Ninguna dependencia externa nueva. Se utilizan exclusivamente APIs estándar de TypeScript/Node.js, en total conformidad con `license-policy.yaml`.

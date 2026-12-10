# language: es
# Source: specs/product/sb-071-nominal-unique-polyglot-steps.md
@SB-071-NOMINAL-UNIQUE-POLYGLOT-STEPS @automated @regression @UC-071-GHERKIN-SCAFFOLD-POLYGLOT-FIX @BR-SPEC-TRACEABILITY-INVARIANT
Característica: Generación de step definitions RED únicas y compilables en C#, Go y Rust
  Escenario: Generación de step definitions RED únicas y compilables en C#, Go y Rust
    Dado dos archivos .feature válidos con pasos que incluyen metacaracteres regex y backticks
    Cuando aisdlc gherkin scaffold genera step definitions para cs, go y rs
    Entonces C# genera clases únicas <FeaturePascalStem>Steps y Go genera Initialize<FeaturePascalStem>Scenario sin stdout de build
    Y Go escapa metacaracteres regex y backticks de forma válida y Rust emite panic! en lugar de todo!

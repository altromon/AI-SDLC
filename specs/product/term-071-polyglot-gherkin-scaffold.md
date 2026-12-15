---
id: TERM-071-POLYGLOT-GHERKIN-SCAFFOLD
type: domain-term
title: Scaffolding BDD Políglota Determinista y Sin Colisiones
status: draft
defined-in: BC-AI-SDLC-GOVERNANCE
---

## Definición

Generación determinista de definiciones de pasos `RED` en `gherkin-scaffold.ts` para C#, Go y Rust que evita volcar `stdout` de `dotnet build`/`cargo test`, parametriza clases/funciones por stem del `.feature` en PascalCase, escapa metacaracteres regex y backticks en Go y usa `panic!()` en Rust para cumplir Clippy estricto.

## Diferenciar De

Se distingue de plantillas estáticas con identificadores fijos (`GeneratedSteps`, `InitializeScenario`) o `todo!()` incompatibles con proyectos multi-feature o reglas estrictas de CHG-069.

## Uso

Ejecutado por `aisdlc gherkin scaffold` para iniciar ciclos TDD Red-Green-Refactor compilables en C#, Go y Rust.

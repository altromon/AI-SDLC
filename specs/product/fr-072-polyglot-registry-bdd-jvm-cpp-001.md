---
id: FR-072-POLYGLOT-REGISTRY-BDD-JVM-CPP-001
type: functional-requirement
title: polyglot-registry-bdd-jvm-cpp
status: draft
derived-from:
  - UC-072-POLYGLOT-REGISTRY-BDD-JVM-CPP
  - BR-SPEC-TRACEABILITY-INVARIANT
verification:
  - scenario-ref: SB-072-NOMINAL-REGISTRY-JVM-CPP
  - scenario-ref: SB-072-FAIL-1-UNKNOWN-LANG-OR-EXCLUDED-DIR
uses-terms:
  - TERM-072-POLYGLOT-LANGUAGE-REGISTRY
---

## Requisito
1. `POLYGLOT_LANGUAGE_REGISTRY` en `@aisdlc/core` DEBE actuar como única fuente de verdad compartida por `coding-rules-templates.ts`, `check.ts`, `gherkin-language-resolver.ts`, `gherkin.ts` y `test-discovery.ts`, unificando la lista de directorios excluidos.
2. `GherkinScaffoldLanguage`, `GHERKIN_GENERATOR_SPECS`, `EXT_TO_LANG` y `getPresentStepLanguages` DEBEN soportar `java` (`*Steps.java`), `kt` (`*Steps.kt`, con alias `'kotlin'`), `c` (`*_steps.c`) y `cpp` (`*_steps.cpp`, Catch2 `BSL-1.0`).
3. `detectDefaultScaffoldLanguage` DEBE reconocer `pom.xml`, `build.gradle`, `build.gradle.kts` y `CMakeLists.txt` y evitar que archivos auxiliares en raíz eclipsen un manifiesto primario en `src/`.

## Justificación
Elimina divergencias entre módulos de detección y scaffolding BDD y extiende la cobertura determinista a ecosistemas JVM y C/C++.

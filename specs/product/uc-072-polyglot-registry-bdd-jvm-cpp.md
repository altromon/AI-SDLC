---
id: UC-072-POLYGLOT-REGISTRY-BDD-JVM-CPP
type: use-case
title: Registro políglota unificado y soporte BDD para JVM (Java/Kotlin) y C/C++
status: draft
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
  - ACT-TECH-LEAD
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-072-POLYGLOT-LANGUAGE-REGISTRY
---

# UC-072-POLYGLOT-REGISTRY-BDD-JVM-CPP: Registro políglota unificado y soporte BDD para JVM (Java/Kotlin) y C/C++

## Resumen
As a ACT-HUMAN-ENGINEER
I want centralizar la definición de lenguajes, extensiones, manifiestos y directorios excluidos en `POLYGLOT_LANGUAGE_REGISTRY` y extender el soporte BDD a `java`, `kt` (alias `kotlin`), `c` y `cpp`
To garantizar paridad determinista entre inicialización, detección de stack y verificación Gherkin sin que scripts auxiliares en raíz oculten manifiestos primarios en `src/`.

## Precondiciones
- `[PRE-1]` El repositorio utiliza `@aisdlc/core` con librerías BDD conformes a `license-policy.yaml` (`MIT` para `io.cucumber:cucumber-java` y `BSL-1.0` para Catch2).

## Flujo Principal
1. Los módulos de inicialización, detección (`aisdlc check`), scaffolding (`aisdlc gherkin scaffold`) y verificación (`aisdlc verify gherkin`) consultan `POLYGLOT_LANGUAGE_REGISTRY` y su lista unificada de directorios excluidos (`REGISTRY-LOOKUP -> LANGUAGE-AND-BDD-RESOLVING`).
2. Para proyectos JVM (`pom.xml`, `build.gradle`, `build.gradle.kts`) o C/C++ (`CMakeLists.txt`), el sistema resuelve `java`, `kt`, `c` y `cpp` (normalizando `'kotlin'` a `'kt'`), y prioriza manifiestos primarios en `src/` frente a auxiliares en raíz (`LANGUAGE-AND-BDD-RESOLVING -> ECOSYSTEM-RESOLVED`).

## Condiciones de Fallo
- `[FAIL-1 -> PRE-1]` Si se solicita un lenguaje no soportado o los archivos residen en directorios excluidos (`target`, `build`, `dist`, `node_modules`, `.venv`, etc.), el lenguaje desconocido es rechazado explícitamente y los directorios excluidos son ignorados (`UNSUPPORTED-LANG-OR-EXCLUDED`).

## Restricciones No Funcionales
- **Fuente Única de Verdad y Licencias**: Cero duplicación entre módulos, cumplimiento `MIT`/`BSL-1.0` y sin cambios en `schemas/`.

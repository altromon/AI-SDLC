---
id: LC-072-POLYGLOT-REGISTRY-BDD-LIFECYCLE
type: domain-lifecycle
title: Ciclo de Vida de Resolución por Registro Políglota Unificado
status: draft
subject: TERM-072-POLYGLOT-LANGUAGE-REGISTRY
states:
  - id: REGISTRY-LOOKUP
    title: Consultando POLYGLOT_LANGUAGE_REGISTRY y Exclusiones
    initial: true
  - id: LANGUAGE-AND-BDD-RESOLVING
    title: Resolviendo Manifiesto Primario y Patrones BDD JVM/C++
  - id: ECOSYSTEM-RESOLVED
    title: Ecosistema y Soporte BDD Resueltos Sin Duplicación
    terminal: true
  - id: UNSUPPORTED-LANG-OR-EXCLUDED
    title: Lenguaje Desconocido Rechazado o Directorio Excluido Ignorado
    terminal: true
transitions:
  - id: TR-072-CONSULT-REGISTRY
    title: Consultar Registro Unificado y Normalizar Alias
    from:
      - REGISTRY-LOOKUP
    to: LANGUAGE-AND-BDD-RESOLVING
    trigger: Todos los consumidores leen POLYGLOT_LANGUAGE_REGISTRY y normalizan kotlin a kt
  - id: TR-072-RESOLVE-PRIMARY-AND-BDD
    title: Resolver Manifiesto Primario y Pasos JVM/C++
    from:
      - LANGUAGE-AND-BDD-RESOLVING
    to: ECOSYSTEM-RESOLVED
    trigger: "Manifiestos JVM/CMake o src/ prevalecen sobre auxiliares en raíz y se soportan *Steps.java/*Steps.kt/*_steps.c/*_steps.cpp"
  - id: TR-072-REJECT-UNKNOWN-OR-EXCLUDED
    title: Rechazar Lenguaje No Soportado o Ignorar Directorios Excluidos
    from:
      - LANGUAGE-AND-BDD-RESOLVING
    to: UNSUPPORTED-LANG-OR-EXCLUDED
    trigger: El identificador de lenguaje no está soportado o la ruta reside en un directorio excluido
---

## Propósito

Define la máquina de estados para la resolución unificada de lenguajes y soporte BDD en JVM y C/C++ (`UC-072-POLYGLOT-REGISTRY-BDD-JVM-CPP`).

## Invariantes

Cero duplicación de mapas de lenguajes o directorios excluidos entre módulos, y prioridad del manifiesto primario en `src/` frente a scripts auxiliares en raíz.

## Semántica de Estados

- `REGISTRY-LOOKUP`: estado inicial consultando `POLYGLOT_LANGUAGE_REGISTRY`.
- `LANGUAGE-AND-BDD-RESOLVING`: estado intermedio normalizando `'kotlin' -> 'kt'` y evaluando manifiestos JVM/CMake/`src/`.
- [ECOSYSTEM-RESOLVED -> NOMINAL]
- [UNSUPPORTED-LANG-OR-EXCLUDED -> FAIL]

## Semántica de Transiciones

- `TR-072-CONSULT-REGISTRY`: `REGISTRY-LOOKUP -> LANGUAGE-AND-BDD-RESOLVING` unificando extensiones y exclusiones.
- `TR-072-RESOLVE-PRIMARY-AND-BDD`: `LANGUAGE-AND-BDD-RESOLVING -> ECOSYSTEM-RESOLVED` soportando `java`, `kt`, `c`, `cpp` con librerías `MIT`/`BSL-1.0`.
- `TR-072-REJECT-UNKNOWN-OR-EXCLUDED`: `REGISTRY-LOOKUP | LANGUAGE-AND-BDD-RESOLVING -> UNSUPPORTED-LANG-OR-EXCLUDED` rechazando lenguajes desconocidos e ignorando directorios excluidos.

## Límites

Aplica a `coding-rules-templates.ts`, `check.ts`, `gherkin-language-resolver.ts`, `gherkin.ts` y `test-discovery.ts`.

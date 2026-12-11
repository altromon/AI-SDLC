---
id: SB-072-FAIL-1-UNKNOWN-LANG-OR-EXCLUDED-DIR
type: structured-behaviour
title: Rechazo de lenguaje desconocido e ignorado de directorios excluidos
status: draft
illustrates:
  - UC-072-POLYGLOT-REGISTRY-BDD-JVM-CPP
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-072-POLYGLOT-REGISTRY-BDD-LIFECYCLE
  transition: TR-072-REJECT-UNKNOWN-OR-EXCLUDED
given:
  - un identificador de lenguaje no soportado o archivos ubicados dentro de directorios excluidos como target, build o .venv
when: se invoca normalizeScaffoldLanguage o el descubrimiento de stacks y pruebas
then:
  - el lenguaje desconocido es rechazado de forma explícita y los archivos en directorios excluidos son ignorados
uses-terms:
  - TERM-072-POLYGLOT-LANGUAGE-REGISTRY
---

## Intención

[COVERS: FAIL-1]
Verifica el rechazo explícito de lenguajes no soportados y el filtrado consistente mediante la lista unificada de directorios excluidos.

## Límites

Cubre `[FAIL-1 -> PRE-1]` en `UC-072-POLYGLOT-REGISTRY-BDD-JVM-CPP` y `TR-072-REJECT-UNKNOWN-OR-EXCLUDED`.

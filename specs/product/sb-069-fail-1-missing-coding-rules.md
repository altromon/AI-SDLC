---
id: SB-069-FAIL-1-MISSING-CODING-RULES
type: structured-behaviour
title: Bloqueo con [CODING-RULES-MISSING] cuando faltan reglas estrictas de un stack
status: draft
illustrates:
  - UC-069-LANGUAGE-AGNOSTIC-CODING-RULES
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-069-LANGUAGE-AGNOSTIC-CODING-RULES-LIFECYCLE
  transition: TR-069-BLOCK-MISSING-RULES
given:
  - un repositorio con un stack soportado detectado en subdirectorios pero sin sus archivos de STACK_FILE_MAP en rootDir
when: se ejecuta collectCodingRulesBypassViolations o aisdlc verify friction
then:
  - se emite una violación [CODING-RULES-MISSING] por cada archivo estricto faltante y la verificación falla
uses-terms:
  - TERM-069-LANGUAGE-AGNOSTIC-CODING-RULES
---

## Intención

[COVERS: FAIL-1]
Verifica que `collectCodingRulesBypassViolations` nunca retorna `[]` silenciosamente cuando un stack detectado carece de sus reglas estrictas en `rootDir`.

## Límites

Cubre `[FAIL-1 -> PRE-1]` en `UC-069-LANGUAGE-AGNOSTIC-CODING-RULES` y `TR-069-BLOCK-MISSING-RULES`.

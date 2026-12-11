---
id: TERM-069-LANGUAGE-AGNOSTIC-CODING-RULES
type: domain-term
title: Detección Recursiva y Cumplimiento de Reglas Estrictas por Stack
status: draft
defined-in: BC-AI-SDLC-GOVERNANCE
---

## Definición

Detección recursiva (`detectProjectStacks`) en subdirectorios anidados de todos los `CodingRuleStack` de `VALID_CODING_RULE_STACKS`, acoplada al despliegue de `STACK_FILE_MAP` en `init`/`migrate` y a la exigencia uniforme `[CODING-RULES-MISSING]` en `collectCodingRulesBypassViolations`.

## Diferenciar De

Se distingue de la inspección limitada al directorio raíz o acoplada únicamente a `Directory.Build.props` o `tsconfig.strict.json`.

## Uso

Ejecutado por `aisdlc init`, `aisdlc migrate`, `aisdlc verify friction` y `aisdlc verify all`.

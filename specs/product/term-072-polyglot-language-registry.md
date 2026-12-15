---
id: TERM-072-POLYGLOT-LANGUAGE-REGISTRY
type: domain-term
title: Registro Políglota Unificado de Lenguajes y Soporte BDD JVM/C++
status: draft
defined-in: BC-AI-SDLC-GOVERNANCE
---

## Definición

Fuente única de verdad (`POLYGLOT_LANGUAGE_REGISTRY` en `@aisdlc/core`) que unifica metadatos de lenguaje, manifiestos, extensiones y directorios excluidos entre inicialización, detección de stack (`detectDefaultScaffoldLanguage`), descubrimiento de pruebas y soporte BDD para `java`, `kt` (alias `kotlin`), `c` y `cpp`.

## Diferenciar De

Se distingue de mapas locales duplicados de extensiones o listas divergentes de directorios excluidos que provocan eclipsamiento de manifiestos primarios en `src/` por archivos auxiliares en la raíz.

## Uso

Consumido por `coding-rules-templates.ts`, `check.ts`, `gherkin-language-resolver.ts`, `gherkin.ts` y `test-discovery.ts`.

---
id: SB-072-NOMINAL-REGISTRY-JVM-CPP
type: structured-behaviour
title: Resolución unificada JVM y C/C++ y prioridad de manifiesto primario
status: draft
illustrates:
  - UC-072-POLYGLOT-REGISTRY-BDD-JVM-CPP
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-072-POLYGLOT-REGISTRY-BDD-LIFECYCLE
  transition: TR-072-RESOLVE-PRIMARY-AND-BDD
given:
  - el registro unificado POLYGLOT_LANGUAGE_REGISTRY en @aisdlc/core
  - proyectos con pom.xml, build.gradle(.kts), CMakeLists.txt o manifiesto primario en src/ junto a requirements.txt en raíz
when: se ejecutan detectDefaultScaffoldLanguage, normalizeScaffoldLanguage y el resolvedor BDD
then:
  - "kotlin se normaliza a kt y se soportan *Steps.java, *Steps.kt, *_steps.c y *_steps.cpp con licencias MIT y BSL-1.0"
  - el manifiesto primario en src/ prevalece sobre archivos auxiliares en la raíz
uses-terms:
  - TERM-072-POLYGLOT-LANGUAGE-REGISTRY
---

## Intención

[COVERS: NOMINAL]
Verifica la fuente única de verdad en `POLYGLOT_LANGUAGE_REGISTRY`, la normalización `kotlin -> kt`, el soporte BDD JVM/C++ y la precedencia de manifiestos en `src/`.

## Límites

Cubre `TR-072-RESOLVE-PRIMARY-AND-BDD` (`LANGUAGE-AND-BDD-RESOLVING -> ECOSYSTEM-RESOLVED`) y `FR-072-POLYGLOT-REGISTRY-BDD-JVM-CPP-001`.

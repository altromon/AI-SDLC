---
id: TERM-064-REASONING-EFFORT-TRAILER
type: domain-term
title: Trailer Git AI-Reasoning-Effort
status: draft
defined-in: BC-AI-SDLC-GOVERNANCE
---

## Definición

Metadato estructurado en mensajes de commit (`AI-Reasoning-Effort: low|medium|high|max`) normalizado a minúsculas, inyectado de forma agnóstica al IDE por `prepare-commit-msg` cuando el autor es un agente IA, y agregado por modelo y nivel de esfuerzo en `reports/dashboard.html`.

## Diferenciar De

Se distingue del trailer `AI-Model` (identificador del modelo) y de la categoría `unspecified` usada en el Dashboard para commits históricos o humanos sin trailer válido.

## Uso

Permite auditar el consumo de cómputo, tokens, líneas y tiempo activo según la profundidad de razonamiento aplicada en cada tarea SDD.

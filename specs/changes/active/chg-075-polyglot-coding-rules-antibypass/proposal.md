---
id: CHG-075-POLYGLOT-CODING-RULES-ANTIBYPASS
type: spec-change-proposal
title: "Polyglot Coding Rules Anti-Bypass and Protected Friction Paths"
status: draft
author: "agent-system-architect"
citations:
  - id: UC-075-POLYGLOT-CODING-RULES-ANTIBYPASS
    digest: sha256:68d635986d8f7885fcd8f984f5fddeea0477350509ba3a80bfd97905dbc13ad6
    comment: Citación de use-case (Polyglot Coding Rules Anti-Bypass Detection and Protected Path Alignment in Verify Friction)
  - id: FR-075-POLYGLOT-CODING-RULES-ANTIBYPASS-001
    digest: sha256:3b3ce9137c43f39c2814e6b769477ec31b097fadeae8ec3afd7e833c19314a8c
    comment: Requerimiento derivado de UC-075-POLYGLOT-CODING-RULES-ANTIBYPASS
pdac-scope: cited
---

# Propuesta de Cambio: CHG-075-POLYGLOT-CODING-RULES-ANTIBYPASS

## 1. Motivación y Alcance
Actualmente, `collectCodingRulesBypassViolations` (`packages/core/src/verifiers/coding-rules-bypass.ts`) solo inspecciona `.NET`, `TypeScript` (parcial), `Python` (parcial) y `Java/Maven`, dejando sin cobertura anti-bypass al resto de stacks de `VALID_CODING_RULE_STACKS` (`javascript`, `angular`, `kotlin`, `rust`, `go`, `c`, `cpp`) y manteniendo un conjunto local `IGNORED_DIRS` sin protección explícita frente a enlaces simbólicos en `walkFiles`. Además, `PROTECTED_BYPASS_PATTERNS` en `packages/core/src/verifiers/progressive-friction.ts` no incluye `specs/privacy/`, `packages/security/`, `privacy-policy.ya?ml` ni `PROTECTED_CODING_RULES_FILES`, creando una brecha respecto a `scripts/guard-branch.cjs` y `STARTER_GUARD_BRANCH_CJS`.

Este incremento (`CMP-075-POLYGLOT-CODING-RULES-ANTIBYPASS`) cubre tres pilares:
1. **Detección Anti-Bypass Políglota (`[CODING-RULES-BYPASS]`)**: Registro uniforme de inspectores por stack cubriendo los 11 stacks de `VALID_CODING_RULE_STACKS`.
2. **Seguridad de Recorrido (`walkFiles`)**: Omisión explícita de `entry.isSymbolicLink()` y unificación de directorios excluidos con `POLYGLOT_EXCLUDED_DIR_SET`.
3. **Alineación de Rutas Protegidas (`[ANTI-PATCH-BYPASS]`)**: Sincronización de `PROTECTED_BYPASS_PATTERNS` y `PROTECTED_CODING_RULES_FILES` entre `progressive-friction.ts`, `scripts/guard-branch.cjs` y `STARTER_GUARD_BRANCH_CJS`.

## 2. Dependencias Externas Evaluadas
- No se incorporan dependencias externas nuevas en `package.json`. Conformidad al 100% con `license-policy.yaml`.

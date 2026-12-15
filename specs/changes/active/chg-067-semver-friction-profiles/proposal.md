---
id: CHG-067-SEMVER-FRICTION-PROFILES
type: spec-change-proposal
title: "SemVer Friction Profiles (patch, minor, major)"
status: draft
author: "agent-system-architect"
citations:
  - id: UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD
    digest: sha256:3bb65228ea76b19d9ed4f57b8ed65c647778c74262deba125c9471ab335fa464
    comment: Citación de use-case (Selección interactiva de perfil de fricción, versionado SemVer por precedencia en aisdlc-increment y bloqueo determinista SDD en guard-branch.cjs)
  - id: FR-061-INCREMENT-PROFILE-AND-SEMVER-GUARD-001
    digest: sha256:87c2a0857c419bfcf7517f5583185ea30372c32bf0ede0d1e4d05474d789694d
    comment: Requisito funcional derivado de UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD
  - id: CMP-CORE
    digest: sha256:3c0c86c308b888a0c7e8c773eb004744518a3f04bea34cb73d4668c2952caedc
    comment: Componente arquitectónico central (@aisdlc/core)
pdac-scope: cited
---

# Propuesta de Cambio: CHG-067-SEMVER-FRICTION-PROFILES

## 1. Motivación y Alcance
Renombrar de forma estricta (cambio incompatible / perfil `major`) los perfiles de fricción progresiva de `patch | standard | critical` a `patch | minor | major` (en prosa: `Patch`, `Minor`, `Major`), alineando la taxonomía de perfiles SDD directamente con Semantic Versioning (SemVer) conforme a `UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD` y `FR-061-INCREMENT-PROFILE-AND-SEMVER-GUARD-001`.

### Alcance del Cambio (Hard Rename sin Alias Retrocompatibles)
- **Esquemas JSON**: `schemas/sdd/spec.schema.json` (`profile.enum` pasa a `["patch", "minor", "major"]`).
- **Core (`@aisdlc/core`)**: `ChangeProfile` / `VALID_CHANGE_PROFILES` en `packages/core/src/types/index.ts`, `progressive-friction.ts`, `manuals.ts`, adaptadores SDD (`openspec.ts`, `speckit.ts`, `scaffold.ts`), y plantillas de inicialización (`agent-templates.ts` incluyendo `LIFECYCLE_SKILL_TEMPLATES` como `aisdlc-increment` y `aisdlc-release-compliance`, `starter-schemas.ts`, `starter-templates.ts`, `coding-rules-templates.ts`).
- **CLI (`@aisdlc/cli`) y MCP (`@aisdlc/mcp`)**: Opciones `--profile <patch|minor|major>` con valor por defecto `minor` y rechazo estricto de `standard` / `critical` en `packages/cli/src/index.ts`, `packages/cli/src/commands/sdd.ts`, `packages/cli/src/commands/check.ts` (mensajes de reclasificación a `'minor' or 'major'`), y `packages/mcp/src/tools/lifecycle.ts`.
- **Hooks, Plantillas, Specs y Pruebas**: `scripts/guard-branch.cjs`, `templates/sdd/spec.template.md`, documentación `process/`, todos los archivos `specs/changes/active/*/spec.md` y `specs/changes/completed/*/spec.md` (~38 archivos) que declaran `profile: standard` o `profile: critical` (incluyendo el propio `chg-067/spec.md` de `critical` -> `major`), y las suites de pruebas existentes en `packages/core/tests/`, `packages/cli/tests/`, `packages/mcp/tests/` y `tests/`.

## 2. Dependencias Externas Evaluadas
- Ninguna dependencia externa nueva incorporada. Se cumplen íntegramente las restricciones de `license-policy.yaml`.

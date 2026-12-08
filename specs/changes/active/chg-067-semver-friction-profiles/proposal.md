---
id: CHG-067-SEMVER-FRICTION-PROFILES
type: spec-change-proposal
title: "SemVer Friction Profiles (patch, minor, major)"
status: draft
author: "agent-system-architect"
citations:
  - id: UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD
    digest: sha256:4f9a1fd1d2dbff8f29f90a21baaab9249cbda87830be072ff357309179960a12
    comment: Citación de use-case (Selección interactiva de perfil de fricción, versionado SemVer por precedencia en aisdlc-increment y bloqueo determinista SDD en guard-branch.cjs)
  - id: FR-061-INCREMENT-PROFILE-AND-SEMVER-GUARD-001
    digest: sha256:4c1bd7dd261363e58a2d9aa6c105e854fca81a9151fc215064b9090cfc91ad55
    comment: Requisito funcional derivado de UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD
  - id: CMP-CORE
    digest: sha256:9b465ca2298476607f1e28bb76f78940a965d6d6a9b4968725465e4726ce4921
    comment: Componente arquitectónico central (@aisdlc/core)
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

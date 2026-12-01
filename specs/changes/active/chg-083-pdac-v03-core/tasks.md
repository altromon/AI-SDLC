---
id: TSK-PLAN-CHG-083-PDAC-V03-CORE
type: task-plan
change-id: CHG-083-PDAC-V03-CORE
title: 'Verifiable Task Breakdown: PDaC v0.3 Deterministic Core, Closed Schemas, Bilingualism, and QR-Aligned Security/Privacy'
version: 1.0.0
schema-version: '1.0'
status: draft
governance-summary:
  autonomous-tasks-count: 2
  human-review-plan-count: 6
  ambiguous-count: 0
  high-risk-manual-count: 0
tasks:
  - id: TSK-083-01
    title: Install closed PDaC v1alpha2 JSON Schemas, align SEC-REQ and PRIV-REQ to QR contract, and update schema registry and starters
    complexity: MEDIUM
    risk-level: HIGH
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm --filter @aisdlc/core test -- schema-registry
    assigned-to: agent-developer
    status: PENDING
    implements-components:
      - CMP-083-PDAC-V03-ENGINE
    implements-contracts:
      - PdacDiagnosticsContract.toJsonPointer
    satisfies-requirements:
      - FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY
      - PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION
  - id: TSK-083-02
    title: Implement fail-closed safe YAML parser, diagnostic code-point ordering, and closed EN/ES section validator (PRODUCT001, PRODUCT002, PRODUCT009, AISDLC001)
    complexity: MEDIUM
    risk-level: HIGH
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm --filter @aisdlc/core test -- yaml-frontmatter bilingual-sections
    assigned-to: agent-developer
    status: PENDING
    implements-components:
      - CMP-083-PDAC-V03-ENGINE
    implements-contracts:
      - PdacDiagnosticsContract.toJsonPointer
      - PdacDiagnosticsContract.compareCodePoints
      - PdacDiagnosticsContract.compareDiagnostics
      - PdacDiagnosticsContract.blockingDiagnostics
      - PdacDiagnosticsContract.mergeDiagnosticReports
      - PdacSafeYamlContract.parseSafeYamlDocument
      - PdacSafeYamlContract.splitMarkdownDocument
      - PdacValidationEngineContract.validateDocumentSections
      - PdacValidationEngineContract.validateStructuredBehaviourLanguage
    satisfies-requirements:
      - FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS
      - SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING
      - PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION
  - id: TSK-083-03
    title: Unify RFC 0038 raw-LF byte SHA-256 digests across pdac-graph and bdd-runner, remove auto-recite from check --fix, and expose aisdlc pdac recite
    complexity: MEDIUM
    risk-level: HIGH
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- digest pdac-recite check
    assigned-to: agent-developer
    status: PENDING
    implements-components:
      - CMP-083-PDAC-V03-ENGINE
      - CMP-CLI
    implements-contracts:
      - PdacDigestContract.contentDigestBytes
      - PdacDigestContract.contentDigest
      - PdacValidationEngineContract.recitePdacCitations
      - PdacCliCommandsContract.runPdacRecite
    satisfies-requirements:
      - FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE
      - SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD
      - SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT
      - PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION
  - id: TSK-083-04
    title: Implement all non-OpenSpec PRODUCT001-113 baseline, lifecycle, overlay, config, citation, and evidence validators with 1:1 RED-to-GREEN unit tests
    complexity: HIGH
    risk-level: MEDIUM
    autonomy-mode: AUTONOMOUS
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm --filter @aisdlc/core test -- pdac-validators
    assigned-to: agent-developer
    status: PENDING
    implements-components:
      - CMP-083-PDAC-V03-ENGINE
    implements-contracts:
      - PdacValidationEngineContract.validatePdacModel
    satisfies-requirements:
      - FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY
      - FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS
      - PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION
  - id: TSK-083-05
    title: Implement AISDLC002-004 and AISDLC008 policy validators, remove *_KEYWORDS regex heuristics, and enforce shrink-only pdac-v5-ratchet.json
    complexity: MEDIUM
    risk-level: HIGH
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm --filter @aisdlc/core test -- aisdlc-policy v5-ratchet testing-coverage
    assigned-to: agent-developer
    status: PENDING
    implements-components:
      - CMP-083-PDAC-V03-ENGINE
    implements-contracts:
      - PdacValidationEngineContract.validatePdacPolicies
      - PdacValidationEngineContract.evaluatePdacV5Ratchet
    satisfies-requirements:
      - FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS
      - FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET
      - SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT
  - id: TSK-083-06
    title: Extend CMP-053-MIGRATE-ENGINE (aisdlc migrate) with jailed PDaC v0.3 mechanical artifact transformer, case-safe lowercase renames, and relative backup manifests
    complexity: MEDIUM
    risk-level: HIGH
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- pdac-v5-artifact-migrator migrate
    assigned-to: agent-developer
    status: PENDING
    implements-components:
      - CMP-053-MIGRATE-ENGINE
      - CMP-CLI
    implements-contracts:
      - PdacV5ArtifactMigrationContract.migratePdacV5Artifacts
    satisfies-requirements:
      - FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET
      - SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT
      - PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION
  - id: TSK-083-07
    title: Author native PDaC v0.3 model for 083 (TERM-083-*, LC-083-*, SB-083-*) outside ratchet and execute repository-wide aisdlc migrate and aisdlc pdac recite
    complexity: HIGH
    risk-level: HIGH
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: quality-gate
      command-or-criteria: npx aisdlc verify schemas && npx aisdlc verify pdac && npx aisdlc verify privacy
    assigned-to: agent-developer
    status: PENDING
    implements-components:
      - CMP-083-PDAC-V03-ENGINE
      - CMP-053-MIGRATE-ENGINE
      - CMP-CLI
    implements-contracts:
      - PdacV5ArtifactMigrationContract.migratePdacV5Artifacts
      - PdacValidationEngineContract.recitePdacCitations
      - PdacValidationEngineContract.evaluatePdacV5Ratchet
    satisfies-requirements:
      - FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY
      - FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE
      - FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS
      - FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS
      - FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET
      - SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING
      - SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD
      - SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT
      - PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION
  - id: TSK-083-08
    title: Implement executable BDD step definitions, CLI E2E suites (verify pdac, pdac recite, migrate, check --fix), and full 12-Gate verification
    complexity: MEDIUM
    risk-level: MEDIUM
    autonomy-mode: AUTONOMOUS
    verification:
      method: cucumber-bdd
      command-or-criteria: pnpm run verify:all
    assigned-to: agent-developer
    status: PENDING
    implements-components:
      - CMP-083-PDAC-V03-ENGINE
      - CMP-053-MIGRATE-ENGINE
      - CMP-CLI
    implements-contracts:
      - PdacValidationEngineContract.validatePdacModel
      - PdacValidationEngineContract.validatePdacPolicies
      - PdacCliCommandsContract.runPdacRecite
    satisfies-requirements:
      - FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY
      - FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE
      - FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS
      - FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS
      - FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET
      - SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING
      - SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD
      - SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT
      - PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION
supersedes: null
superseded-by: null
---

# Verifiable Task Breakdown: CHG-083-PDAC-V03-CORE

## 1. Human Autonomy and Governance Classification Matrix

| Autonomy Mode | Badge | Activation Criterion | Agent & Human Behavior |
| :--- | :---: | :--- | :--- |
| **`AUTONOMOUS`** | 🟢 | Bounded validator / BDD test suites governed by closed spec contracts. | Autonomous Red-Green-Refactor execution with full unit & BDD test verification. |
| **`HUMAN_REVIEW_PLAN`** | 🟡 | Protected `schemas/`, cryptographic digest contracts, parser security, and repository migration. | Requires Human Gate 1 plan approval prior to Step 5 execution. |
| **`AMBIGUOUS`** | 🟠 | Unresolved product or architectural ambiguity (`0` tasks in `CHG-083`). | Blocked until upstream clarification. |
| **`HIGH_RISK_MANUAL`** | 🔴 | Destructive production infrastructure or irreversible key operations (`0` tasks). | Direct human execution only. |

---

## 2. Detailed Atomic Tasks, Touch-Scope & Verification Checkpoints

### `TSK-083-01`: Install Closed PDaC `v1alpha2` Schemas, Align `SEC-REQ`/`PRIV-REQ` to `QR`, and Regenerate Starters
- **Mode**: `HUMAN_REVIEW_PLAN` 🟡 | **Components**: `CMP-083-PDAC-V03-ENGINE`
- **Scope**: Install verbatim upstream `juangcarmona/productshape` `schemas/v1alpha2/` closed JSON Schemas in `schemas/product/` (`common.schema.json`, 11 product artifact schemas keeping `domain-lifecycle.schema.json` 100% byte-compatible with upstream, `verification-evidence.schema.json`, `citation-sidecar.schema.json`, `product-change.schema.json`, `config.schema.json`), delete legacy `schemas/product/requirement.schema.json` and `schemas/product/term.schema.json`, update `schemas/security/security-req.schema.json` and `schemas/privacy/privacy-req.schema.json` to require `quality-attribute`, `applies-to` (`[JRN|UC|BC|LC]`), and `verification` (`additionalProperties: false`), pre-register `common.schema.json` URN in `Ajv2020({ allowUnionTypes: true })` (`schema-registry.ts`, `schemas.ts`) without echoing scalar values on error (`PRIV-REQ-083-01`), and regenerate `packages/core/src/init/starter-schemas.ts` via `scripts/generate-starters.ts`.
- **files-touched**:
  - `schemas/product/common.schema.json`
  - `schemas/security/security-req.schema.json`
  - `schemas/privacy/privacy-req.schema.json`
  - `packages/core/src/pdac/schema-registry.ts`
  - `packages/core/src/verifiers/schemas.ts`
  - `packages/core/src/init/starter-schemas.ts`
- **Verification**: `pnpm --filter @aisdlc/core test -- schema-registry`

### `TSK-083-02`: Safe YAML Parser, RFC 6901 Pointers, Code-Point Sorting & Closed Bilingual (`en`/`es`) Sections
- **Mode**: `HUMAN_REVIEW_PLAN` 🟡 | **Components**: `CMP-083-PDAC-V03-ENGINE`
- **Scope**: Implement `packages/core/src/pdac/diagnostics.ts` (`toJsonPointer`, `compareCodePoints`, `compareDiagnostics`, `blockingDiagnostics`, `mergeDiagnosticReports`), `packages/core/src/pdac/yaml-frontmatter.ts` (`parseSafeYamlDocument`, `splitMarkdownDocument` enforcing `<= 256 KiB` cap and rejecting `&`, `*`, `<<`, `!`/`!!`, duplicate keys, and `__proto__`/`constructor`/`prototype` with `PRODUCT001`), and `packages/core/src/pdac/bilingual-sections.ts` (`validateDocumentSections` and `validateStructuredBehaviourLanguage` for `PRODUCT009` and `AISDLC001` across all 14 governed kinds), with dedicated RED $\rightarrow$ GREEN unit tests for `PRODUCT001`, `PRODUCT002`, `PRODUCT009`, and `AISDLC001`.
- **files-touched**:
  - `packages/core/src/pdac/diagnostics.ts`
  - `packages/core/src/pdac/yaml-frontmatter.ts`
  - `packages/core/src/pdac/bilingual-sections.ts`
- **Verification**: `pnpm --filter @aisdlc/core test -- yaml-frontmatter bilingual-sections`

### `TSK-083-03`: RFC 0038 Raw-LF Byte SHA-256 Unification, `check --fix` Isolation & `aisdlc pdac recite`
- **Mode**: `HUMAN_REVIEW_PLAN` 🟡 | **Components**: `CMP-083-PDAC-V03-ENGINE`, `CMP-CLI`
- **Scope**: Implement `packages/core/src/pdac/digest.ts` (`contentDigestBytes`, `contentDigest` normalizing CRLF and lone CR in lossless `latin1` byte space without stripping `Revision History` or BOMs), unify `packages/core/src/verifiers/pdac-graph.ts` and `packages/core/src/verifiers/bdd-runner.ts` (`computeLfSha256`) onto raw-LF digests, remove `syncPdacDigests` from `packages/cli/src/commands/check.ts` (`runAutoFix`), and implement `recitePdacCitations` + CLI subcommand `aisdlc pdac recite [target]` (`packages/cli/src/commands/pdac.ts`, `packages/cli/src/index.ts`) with `fs.realpathSync(repoRoot)` jailing, protected-branch refusal (`main`, `master`, `release/*`), `--dry-run`, and POSIX-relative `--json` output.
- **files-touched**:
  - `packages/core/src/pdac/digest.ts`
  - `packages/core/src/verifiers/pdac-graph.ts`
  - `packages/core/src/verifiers/bdd-runner.ts`
  - `packages/cli/src/commands/check.ts`
  - `packages/cli/src/commands/pdac.ts`
  - `packages/cli/src/index.ts`
- **Verification**: `pnpm test -- digest pdac-recite check`

### `TSK-083-04`: Complete Non-OpenSpec `PRODUCT001`–`113` Validator Suite with 1:1 RED $\rightarrow$ GREEN Unit Tests
- **Mode**: `AUTONOMOUS` 🟢 | **Components**: `CMP-083-PDAC-V03-ENGINE`
- **Scope**: Implement pure AST-compliant validators in `packages/core/src/pdac/validators-baseline.ts`, `validators-changes-config.ts`, and `validators-citations-evidence.ts` covering every non-OpenSpec `PRODUCT*` diagnostic code (`001`–`014`, `020`–`029`, `033`–`034`, `042`, `050`–`052`, `060`–`067`, `080`–`081`, `101`, `103`–`108`, `111`–`113` — all 50 non-OpenSpec codes, encompassing the 42 core model/citation/evidence/lifecycle codes + 8 overlay/config codes, excluding only external CLI `PRODUCT068`–`069`), keeping `security/` and `privacy/` isolated from `product/` discovery (`0` `PRODUCT003` false positives), with at least 1 dedicated RED $\rightarrow$ GREEN unit test per code.
- **files-touched**:
  - `packages/core/src/pdac/validators-baseline.ts`
  - `packages/core/src/pdac/validators-changes-config.ts`
  - `packages/core/src/pdac/validators-citations-evidence.ts`
  - `packages/core/src/verifiers/pdac-graph.ts`
- **Verification**: `pnpm --filter @aisdlc/core test -- pdac-validators`

### `TSK-083-05`: `AISDLC002`–`004` & `AISDLC008` Policy Validators, `*_KEYWORDS` Deletion & Shrink-Only `pdac-v5-ratchet.json`
- **Mode**: `HUMAN_REVIEW_PLAN` 🟡 | **Components**: `CMP-083-PDAC-V03-ENGINE`
- **Scope**: Implement `packages/core/src/pdac/validators-aisdlc-policy.ts` (`AISDLC002` 4-role `LC-*` topology with `[<STATE-ID> -> NOMINAL | FAIL]` body tags, `AISDLC003` reverse-BFS deadlock-free liveness, `AISDLC004` `[PRE-k]` & `[FAIL-j -> PRE-k | BR-*]` 1:1 `SB-*` coverage, `AISDLC008` executable `verification[].scenario-ref` + `SEC-REQ`/`PRIV-REQ` = `QR` parity), delete `NOMINAL_KEYWORDS`, `BOUNDARY_KEYWORDS`, and `INVALID_KEYWORDS` from `packages/core/src/verifiers/testing-coverage.ts`, and implement `packages/core/src/pdac/v5-ratchet.ts` (`evaluatePdacV5Ratchet` enforcing closed schema + frozen ceiling `<= 49` legacy `UC-*` and `<= 82` legacy requirements strictly on `AISDLC004`/`AISDLC008`), with dedicated RED $\rightarrow$ GREEN unit tests for each of the 5 `AISDLC*` codes (`AISDLC001`–`004`, `AISDLC008`) and ratchet anti-expansion rules.
- **files-touched**:
  - `packages/core/src/pdac/validators-aisdlc-policy.ts`
  - `packages/core/src/pdac/v5-ratchet.ts`
  - `packages/core/src/verifiers/testing-coverage.ts`
  - `packages/core/src/verifiers/pdac-graph.ts`
- **Verification**: `pnpm --filter @aisdlc/core test -- aisdlc-policy v5-ratchet testing-coverage`

### `TSK-083-06`: Confined Mechanical PDaC v0.3 Artifact Transformer in `CMP-053-MIGRATE-ENGINE` (`aisdlc migrate`)
- **Mode**: `HUMAN_REVIEW_PLAN` 🟡 | **Components**: `CMP-053-MIGRATE-ENGINE`, `CMP-CLI`
- **Scope**: Implement `packages/core/src/migrate/pdac-v5-artifact-migrator.ts` (`migratePdacV5Artifacts`) and wire into `packages/core/src/migrate/service.ts` and `packages/cli/src/commands/migrate.ts` to transform legacy v4 frontmatter properties and `##` headings across `ACT-*`, `JRN-*`, `BC-*`, `BR-*`, `UC-*`, `FR-*`, `QR-*`, `SEC-REQ-*`, and `PRIV-REQ-*` into closed `v1alpha2` / `QR`-aligned structures, perform two-step case-safe `<id.toLowerCase()>.md` renames after validating `id` (`^[A-Z0-9]+(-[A-Z0-9]+)*$`) inside `fs.realpathSync(repoRoot)` confinement, verify `.gitignore` includes `.backup/` before backup creation, and write only relative POSIX paths, SHA-256 digests, and byte counts into `manifest.json`.
- **files-touched**:
  - `packages/core/src/migrate/pdac-v5-artifact-migrator.ts`
  - `packages/core/src/migrate/service.ts`
  - `packages/core/src/migrate/backup-manager.ts`
  - `packages/cli/src/commands/migrate.ts`
- **Verification**: `pnpm test -- pdac-v5-artifact-migrator migrate`

### `TSK-083-07`: Native PDaC v0.3 Authoring for `083` (`TERM-083-*`, `LC-083-*`, `SB-083-*`) & Repository-Wide `aisdlc migrate` + `aisdlc pdac recite`
- **Mode**: `HUMAN_REVIEW_PLAN` 🟡 | **Components**: `CMP-083-PDAC-V03-ENGINE`, `CMP-053-MIGRATE-ENGINE`, `CMP-CLI`
- **Scope**: Author native PDaC v0.3 domain and behaviour artifacts (`TERM-083-*`, `LC-083-*` with 4-role topology and `[NOMINAL]`/`[FAIL]` polarity tags, `SB-083-*` covering nominal flow, `[FAIL-1]`..`[FAIL-4]`, and `LC-083-*` transitions), migrate `UC-083-PDAC-V03-CORE`, `BR-083-01`..`02`, `FR-083-01`..`05`, `SEC-REQ-083-01`..`03`, and `PRIV-REQ-083-01` natively outside `pdac-v5-ratchet.json` (`0` `*-083-*` entries), execute `aisdlc migrate` across all 150 pre-existing repository artifacts + `examples/sentinel-core/`, write `pdac-v5-ratchet.json` (`49` legacy `UC-*` for `AISDLC004`, `82` legacy requirements for `AISDLC008`), and run `aisdlc pdac recite` so all 23 `SEC-REQ-*` and 2 `PRIV-REQ-*` and 100% of repository specifications pass with `0` PDaC errors.
- **files-touched**:
  - `specs/product/UC-083-PDAC-V03-CORE.md`
  - `specs/product/BR-083-01-DETERMINISTIC-PDAC-CONTRACT.md`
  - `specs/product/BR-083-02-MONOTONIC-RATCHET-INVARIANT.md`
  - `specs/product/FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY.md`
  - `specs/product/FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE.md`
  - `specs/product/FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS.md`
  - `specs/product/FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS.md`
  - `specs/product/FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET.md`
  - `specs/security/requirements/SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING.md`
  - `specs/security/requirements/SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD.md`
  - `specs/security/requirements/SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT.md`
  - `specs/privacy/requirements/PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION.md`
- **Verification**: `npx aisdlc verify schemas && npx aisdlc verify pdac && npx aisdlc verify privacy`

### `TSK-083-08`: Executable BDD Step Definitions, CLI E2E Suites & Full 12-Gate Sign-Off
- **Mode**: `AUTONOMOUS` 🟢 | **Components**: `CMP-083-PDAC-V03-ENGINE`, `CMP-053-MIGRATE-ENGINE`, `CMP-CLI`
- **Scope**: Implement executable BDD step definitions in `tests/steps/` and CLI E2E integration suites covering `@UC-083-PDAC-V03-CORE`, `@FR-083-01`..`05`, `@SEC-REQ-083-01`..`03`, `@PRIV-REQ-083-01`, and `@CHG-083-PDAC-V03-CORE` (Happy Path, Sad Path, Boundary Values across `aisdlc verify pdac --json`, `aisdlc pdac recite`, `aisdlc migrate`, and `aisdlc check --fix`), rebuild `@aisdlc/core` and `@aisdlc/cli`, confirm AST complexity compliance (`verify:quality`), and pass all 12 Quality Gates (`pnpm run verify:all`).
- **files-touched**:
  - `packages/core/src/index.ts`
  - `packages/cli/src/index.ts`
- **Verification**: `pnpm run verify:all`

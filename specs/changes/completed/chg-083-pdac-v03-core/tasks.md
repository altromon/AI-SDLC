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
    title: Install closed PDaC v1alpha2 JSON Schemas, map task-plan schema, align SEC-REQ and PRIV-REQ to QR contract, eliminate err.data scalar echo, and regenerate starters
    complexity: MEDIUM
    risk-level: HIGH
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm --filter @aisdlc/core test -- schema-registry schemas
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-083-PDAC-V03-ENGINE
    implements-contracts:
      - PdacDiagnosticsContract.toJsonPointer
    satisfies-requirements:
      - FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY
      - PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION
  - id: TSK-083-02
    title: Implement scalar/comment-aware YAML pre-lexer, shared JSON_SCHEMA parser across verifiers, fence/comment stripper, code-point ordering, and closed EN/ES section validator
    complexity: MEDIUM
    risk-level: HIGH
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm --filter @aisdlc/core test -- yaml-frontmatter bilingual-sections
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-083-PDAC-V03-ENGINE
    implements-contracts:
      - PdacDiagnosticsContract.toJsonPointer
      - PdacDiagnosticsContract.compareCodePoints
      - PdacDiagnosticsContract.compareDiagnostics
      - PdacDiagnosticsContract.blockingDiagnostics
      - PdacDiagnosticsContract.mergeDiagnosticReports
      - PdacSafeYamlContract.scanSafeYamlPreLexer
      - PdacSafeYamlContract.parseSafeYamlDocument
      - PdacSafeYamlContract.splitMarkdownDocument
      - PdacSafeYamlContract.stripCodeFencesAndHtmlComments
      - PdacValidationEngineContract.validateDocumentSections
      - PdacValidationEngineContract.validateStructuredBehaviourLanguage
    satisfies-requirements:
      - FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS
      - SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING
      - PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION
  - id: TSK-083-03
    title: Unify RFC 0038 raw-LF SHA-256 digests, enforce CLI and MCP anti-silent-recite parity (check --fix, sdd_check_fix, verify_pdac), and expose detached-HEAD-safe aisdlc pdac recite
    complexity: MEDIUM
    risk-level: HIGH
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- digest pdac-recite check mcp
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-083-PDAC-V03-ENGINE
      - CMP-CLI
      - CMP-MCP-SERVER
    implements-contracts:
      - PdacDigestContract.contentDigestBytes
      - PdacDigestContract.contentDigest
      - PdacValidationEngineContract.recitePdacCitations
      - PdacCliCommandsContract.runPdacRecite
      - PdacMcpParityContract.registerSddCheckFixTool
      - PdacMcpParityContract.registerVerifyPdacTool
    satisfies-requirements:
      - FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE
      - SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD
      - SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT
      - PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION
  - id: TSK-083-04
    title: Implement all 50 non-OpenSpec PRODUCT* validators (PRODUCT001-113 excluding PRODUCT068-069) with 1:1 RED-to-GREEN unit tests
    complexity: HIGH
    risk-level: MEDIUM
    autonomy-mode: AUTONOMOUS
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm --filter @aisdlc/core test -- pdac-validators
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-083-PDAC-V03-ENGINE
    implements-contracts:
      - PdacValidationEngineContract.validatePdacModel
    satisfies-requirements:
      - FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY
      - FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS
      - PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION
  - id: TSK-083-05
    title: Implement AISDLC002-004 and AISDLC008 policy validators, align downstream verifiers (testing-coverage, gherkin, traceability, duplicates, progressive-friction), and enforce immutable shrink-only pdac-v5-ratchet.json
    complexity: HIGH
    risk-level: HIGH
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm --filter @aisdlc/core test -- aisdlc-policy v5-ratchet testing-coverage gherkin traceability duplicates progressive-friction
    assigned-to: agent-developer
    status: COMPLETED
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
    title: Extend CMP-053-MIGRATE-ENGINE with ancestor-jailed .git-denylisted PDaC v0.3 transformer, Git-index case-safe lowercase renames with NTFS rollback, and v1alpha2-safe sdd_integrate
    complexity: MEDIUM
    risk-level: HIGH
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- pdac-v5-artifact-migrator fs-jail migrate integration
    assigned-to: agent-developer
    status: COMPLETED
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
    title: Author native PDaC v0.3 model for 083 (TERM-083-*, LC-083-*, SB-083-* with COVERS markers) outside ratchet and execute root (138) + sentinel-core (8) aisdlc migrate and aisdlc pdac recite
    complexity: HIGH
    risk-level: HIGH
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: quality-gate
      command-or-criteria: npx aisdlc verify schemas && npx aisdlc verify pdac && npx aisdlc verify privacy && pnpm run verify:example
    assigned-to: agent-developer
    status: COMPLETED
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
    title: Implement executable BDD step definitions, CLI and MCP E2E suites (verify pdac, pdac recite, migrate, check --fix, sdd_check_fix), and full 12-Gate + verify:example verification
    complexity: MEDIUM
    risk-level: MEDIUM
    autonomy-mode: AUTONOMOUS
    verification:
      method: cucumber-bdd
      command-or-criteria: pnpm run verify:all && pnpm run verify:example
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-083-PDAC-V03-ENGINE
      - CMP-053-MIGRATE-ENGINE
      - CMP-CLI
      - CMP-MCP-SERVER
    implements-contracts:
      - PdacValidationEngineContract.validatePdacModel
      - PdacValidationEngineContract.validatePdacPolicies
      - PdacCliCommandsContract.runPdacRecite
      - PdacMcpParityContract.registerSddCheckFixTool
      - PdacMcpParityContract.registerVerifyPdacTool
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

### `TSK-083-01`: Install Closed PDaC `v1alpha2` Schemas, Map `task-plan`, Align `SEC-REQ`/`PRIV-REQ` to `QR`, Eliminate `err.data` Echo & Regenerate Starters
- **Mode**: `HUMAN_REVIEW_PLAN` 🟡 | **Components**: `CMP-083-PDAC-V03-ENGINE`
- **Scope**: Install verbatim upstream `juangcarmona/productshape` `schemas/v1alpha2/` closed JSON Schemas (`common.schema.json` + 11 product artifact schemas keeping `domain-lifecycle.schema.json` and `structured-behaviour.schema.json` 100% byte-compatible with upstream + `verification-evidence.schema.json`, `citation-sidecar.schema.json`, `product-change.schema.json`, `config.schema.json`), delete legacy `schemas/product/requirement.schema.json` and `schemas/product/term.schema.json`, update `schemas/sdd/tasks.schema.json` task ID pattern to `^TSK-[0-9]{3,}(-[A-Z0-9]+)*$` and map `'task-plan': 'schemas/sdd/tasks.schema.json'` in `schemas.ts`, align `schemas/security/security-req.schema.json` and `schemas/privacy/privacy-req.schema.json` to require `quality-attribute`, `applies-to` (`[JRN|UC|BC|LC]`), and `verification` (`additionalProperties: false`), pre-register `common.schema.json` URN in `Ajv2020({ allowUnionTypes: true })`, remove raw `String(err.data)` scalar interpolation from `KEYWORD_FORMATTERS` in `schemas.ts` and `pdac/schema-registry.ts` (`PRIV-REQ-083-01`), and regenerate `packages/core/src/init/starter-schemas.ts` via `scripts/generate-starters.ts`.
- **files-touched**:
  - `schemas/product/common.schema.json`
  - `schemas/product/actor.schema.json`
  - `schemas/product/bounded-context.schema.json`
  - `schemas/product/business-rule.schema.json`
  - `schemas/product/constraint.schema.json`
  - `schemas/product/domain-lifecycle.schema.json`
  - `schemas/product/domain-term.schema.json`
  - `schemas/product/functional-requirement.schema.json`
  - `schemas/product/journey.schema.json`
  - `schemas/product/quality-requirement.schema.json`
  - `schemas/product/structured-behaviour.schema.json`
  - `schemas/product/use-case.schema.json`
  - `schemas/product/verification-evidence.schema.json`
  - `schemas/product/citation-sidecar.schema.json`
  - `schemas/product/product-change.schema.json`
  - `schemas/product/config.schema.json`
  - `schemas/product/requirement.schema.json`
  - `schemas/product/term.schema.json`
  - `schemas/security/security-req.schema.json`
  - `schemas/privacy/privacy-req.schema.json`
  - `schemas/sdd/tasks.schema.json`
  - `packages/core/src/pdac/schema-registry.ts`
  - `packages/core/src/verifiers/schemas.ts`
  - `scripts/generate-starters.ts`
  - `packages/core/src/init/starter-schemas.ts`
- **Verification**: `pnpm --filter @aisdlc/core test -- schema-registry schemas`

### `TSK-083-02`: Scalar/Comment-Aware YAML Pre-Lexer, Shared Single Parser, Fence/Comment Stripper & Closed Bilingual (`en`/`es`) Sections
- **Mode**: `HUMAN_REVIEW_PLAN` 🟡 | **Components**: `CMP-083-PDAC-V03-ENGINE`
- **Scope**: Implement `packages/core/src/pdac/diagnostics.ts` (`toJsonPointer`, `compareCodePoints`, `compareDiagnostics`, `blockingDiagnostics`, `mergeDiagnosticReports`), `packages/core/src/pdac/yaml-frontmatter.ts` (`scanSafeYamlPreLexer` rejecting structural `&anchor`, `*alias`, `!tag`/`!!tag`, and unquoted `<<:` before `yaml.load(..., { schema: yaml.JSON_SCHEMA })` while permitting literal `&`, `*`, `!`, `<<:` inside `'...'`, `"..."`, `|`/`>` block scalars, and `#` comments; `parseSafeYamlDocument` enforcing `<= 256 KiB` cap and rejecting duplicate keys and `__proto__`/`constructor`/`prototype` with `PRODUCT001`; `splitMarkdownDocument`; `stripCodeFencesAndHtmlComments`), share that single frontmatter parser across `schemas.ts`, `pdac-graph.ts`, `traceability.ts`, `duplicates.ts`, `testing-coverage.ts`, and `progressive-friction.ts`, and implement `packages/core/src/pdac/bilingual-sections.ts` (`validateDocumentSections` enforcing exact subsequence order of required `##` headings while allowing non-conflicting optional trailing sections for `PRODUCT009` and homogeneous `en`/`es` headings for `AISDLC001`, plus `validateStructuredBehaviourLanguage`), with dedicated RED $\rightarrow$ GREEN unit tests for `PRODUCT001`, `PRODUCT002`, `PRODUCT009`, and `AISDLC001`.
- **files-touched**:
  - `packages/core/src/pdac/diagnostics.ts`
  - `packages/core/src/pdac/yaml-frontmatter.ts`
  - `packages/core/src/pdac/bilingual-sections.ts`
  - `packages/core/src/verifiers/schemas.ts`
  - `packages/core/src/verifiers/pdac-graph.ts`
  - `packages/core/src/verifiers/traceability.ts`
  - `packages/core/src/verifiers/duplicates.ts`
  - `packages/core/src/verifiers/testing-coverage.ts`
  - `packages/core/src/verifiers/progressive-friction.ts`
- **Verification**: `pnpm --filter @aisdlc/core test -- yaml-frontmatter bilingual-sections`

### `TSK-083-03`: RFC 0038 Raw-LF Byte SHA-256 Unification, CLI & MCP Anti-Silent-Recite Parity & Detached-HEAD-Safe `aisdlc pdac recite`
- **Mode**: `HUMAN_REVIEW_PLAN` 🟡 | **Components**: `CMP-083-PDAC-V03-ENGINE`, `CMP-CLI`, `CMP-MCP-SERVER`
- **Scope**: Implement `packages/core/src/pdac/digest.ts` (`contentDigestBytes`, `contentDigest` normalizing CRLF and lone CR in lossless `latin1` byte space without stripping `Revision History` or BOMs), unify `packages/core/src/verifiers/pdac-graph.ts` and `packages/core/src/verifiers/bdd-runner.ts` (`computeLfSha256`) onto raw-LF digests, remove `syncPdacDigests` from `packages/cli/src/commands/check.ts` (`runAutoFix`) AND `packages/mcp/src/tools/lifecycle.ts` (`registerSddCheckFixTool`), remove unguarded `autoSync` from `packages/mcp/src/tools/verification.ts` (`registerVerifyPdacTool`), and implement `recitePdacCitations` + CLI subcommand `aisdlc pdac recite [target]` (`packages/cli/src/commands/pdac.ts`, `packages/cli/src/index.ts`) with all-ancestor `fs.realpathSync(repoRoot)` jailing + `.git/` denylist, direct `git symbolic-ref --quiet --short HEAD` verification failing closed (`exit 1`, zero `branchOverride` option, zero disk writes) on `main`, `master`, `release/*`, or detached/unknown `HEAD`, `--dry-run`, and POSIX-relative `--json` output.
- **files-touched**:
  - `packages/core/src/pdac/digest.ts`
  - `packages/core/src/verifiers/pdac-graph.ts`
  - `packages/core/src/verifiers/bdd-runner.ts`
  - `packages/cli/src/commands/check.ts`
  - `packages/cli/src/commands/pdac.ts`
  - `packages/cli/src/index.ts`
  - `packages/mcp/src/tools/lifecycle.ts`
  - `packages/mcp/src/tools/verification.ts`
- **Verification**: `pnpm test -- digest pdac-recite check mcp`

### `TSK-083-04`: Complete 50 Non-OpenSpec `PRODUCT*` Validator Suite (`PRODUCT001`–`113` excluding `PRODUCT068`–`069`) with 1:1 RED $\rightarrow$ GREEN Unit Tests
- **Mode**: `AUTONOMOUS` 🟢 | **Components**: `CMP-083-PDAC-V03-ENGINE`
- **Scope**: Implement pure AST-compliant validators in `packages/core/src/pdac/validators-baseline.ts`, `validators-changes-config.ts`, and `validators-citations-evidence.ts` covering all **50 non-OpenSpec `PRODUCT*` diagnostic codes** (`001`–`014`, `020`–`029`, `033`–`034`, `042`, `050`–`052`, `060`–`067`, `080`–`081`, `101`, `103`–`108`, `111`–`113`, excluding only OpenSpec CLI `PRODUCT068`–`069`), stripping code fences/HTML comments before `PRODUCT108` scanning while reading raw LF lines for `<!-- pdac:cite ... -->` carrier validation (`PRODUCT062`, `PRODUCT067`), keeping `security/` and `privacy/` isolated from `product/` discovery (`0` `PRODUCT003` false positives), with at least 1 dedicated RED $\rightarrow$ GREEN unit test per each of the 50 codes.
- **files-touched**:
  - `packages/core/src/pdac/validators-baseline.ts`
  - `packages/core/src/pdac/validators-changes-config.ts`
  - `packages/core/src/pdac/validators-citations-evidence.ts`
  - `packages/core/src/verifiers/pdac-graph.ts`
- **Verification**: `pnpm --filter @aisdlc/core test -- pdac-validators`

### `TSK-083-05`: `AISDLC002`–`004` & `AISDLC008` Policies, Downstream Gate Alignment (`testing-coverage`, `gherkin`, `traceability`, `duplicates`, `progressive-friction`) & Immutable Shrink-Only Ratchet
- **Mode**: `HUMAN_REVIEW_PLAN` 🟡 | **Components**: `CMP-083-PDAC-V03-ENGINE`
- **Scope**: Implement `packages/core/src/pdac/validators-aisdlc-policy.ts` after `stripCodeFencesAndHtmlComments`: `AISDLC002` (4-role `LC-*` topology with strict 1-to-1 single-polarity `[<STATE-ID> -> NOMINAL | FAIL]` on `terminal: true` states only), `AISDLC003` (reverse-BFS deadlock-free liveness), `AISDLC004` (unique `[PRE-k]` & `[FAIL-j -> PRE-k | BR-*]` and strict 1:1 non-retired `SB-*` `[COVERS: NOMINAL | FAIL-j]` markers under `## Intent`/`## Intención`), `AISDLC008` (`verification[].scenario-ref` + `SEC-REQ`/`PRIV-REQ` = `QR` parity). Update downstream verifiers: (a) `testing-coverage.ts` — delete `NOMINAL_KEYWORDS`, `BOUNDARY_KEYWORDS`, `INVALID_KEYWORDS` AND delete untagged `chunk.isOutline && !isInvalid` / `!isInvalid && !isBoundary` fallbacks, support `functional-requirement`/`quality-requirement`/`constraint` and `scenario-ref`; (b) `gherkin.ts` — fix nested `id:` clobber in `parseMarkdownFrontmatter` via indent-aware top-level parsing and support deterministic `.feature` sync for `SB-*` / `scenario-ref`; (c) `traceability.ts` — support `derived-from`, `applies-to`, and `scenario-ref`; (d) `duplicates.ts` — include `PRIV-REQ-`, `privacy-requirement`, `functional-requirement`, `quality-requirement`, and unnumbered `## Requirement`/`## Requisito` extraction; (e) `v5-ratchet.ts` & `progressive-friction.ts` — enforce immutable compiled `ReadonlySet<string>` (`48` root `UC-*` / `79` root reqs; `1` example `UC-*` / `3` example reqs; zero `*-083-*`) + Git-base subset check ($E_{\text{curr}} \subseteq E_{\text{base}}$) + Gate 10 `PROTECTED_BYPASS_PATTERNS` entry for `pdac-v5-ratchet.json`, with dedicated RED $\rightarrow$ GREEN unit tests per `AISDLC001`–`004` and `AISDLC008`.
- **files-touched**:
  - `packages/core/src/pdac/validators-aisdlc-policy.ts`
  - `packages/core/src/pdac/v5-ratchet.ts`
  - `packages/core/src/verifiers/testing-coverage.ts`
  - `packages/core/src/verifiers/gherkin.ts`
  - `packages/core/src/verifiers/traceability.ts`
  - `packages/core/src/verifiers/duplicates.ts`
  - `packages/core/src/verifiers/progressive-friction.ts`
  - `packages/core/src/verifiers/pdac-graph.ts`
- **Verification**: `pnpm --filter @aisdlc/core test -- aisdlc-policy v5-ratchet testing-coverage gherkin traceability duplicates progressive-friction`

### `TSK-083-06`: Ancestor-Jailed `.git`-Denylisted PDaC v0.3 Transformer, Git-Index Case-Safe Rename & `v1alpha2`-Safe `sdd_integrate`
- **Mode**: `HUMAN_REVIEW_PLAN` 🟡 | **Components**: `CMP-053-MIGRATE-ENGINE`, `CMP-CLI`
- **Scope**: Reuse `FileSystemJailAdapter`, `isSafeWithinRoot`, and `TimestampedBackupManagerAdapter` (DRY) while hardening `packages/core/src/migrate/fs-jail.ts` to walk and `fs.realpathSync`-resolve all existing ancestor directories, enforce an explicit post-`realpathSync` `.git/` denylist, and allow governed PDaC directories (`product/`, `specs/`, `security/`, `privacy/`, `examples/`). Implement `packages/core/src/migrate/pdac-v5-artifact-migrator.ts` (`migratePdacV5Artifacts`) wired into `service.ts` / `commands/migrate.ts` to transform v4 frontmatters and `##` headings to closed `v1alpha2` / `QR`-aligned structures, execute two-step `git mv` (when inside a Git worktree, or two-step `fs.renameSync` fallback) after validating `id` (`^[A-Z0-9]+(-[A-Z0-9]+)*$`) so Windows `core.ignorecase=true` Git indexes record lowercase filenames, ensure `backup-manager.ts` / `transaction-manager.ts` unlink renamed lowercase files and restore original casing on NTFS rollback with relative-only `manifest.json`, and update `packages/core/src/adapters/sdd/integration.ts` so `sdd_integrate` never injects `version` or `## Historial de Revisiones` onto closed `v1alpha2` artifacts.
- **files-touched**:
  - `packages/core/src/migrate/fs-jail.ts`
  - `packages/core/src/migrate/backup-manager.ts`
  - `packages/core/src/migrate/transaction-manager.ts`
  - `packages/core/src/migrate/pdac-v5-artifact-migrator.ts`
  - `packages/core/src/migrate/service.ts`
  - `packages/core/src/utils/fs.ts`
  - `packages/core/src/adapters/sdd/integration.ts`
  - `packages/cli/src/commands/migrate.ts`
- **Verification**: `pnpm test -- pdac-v5-artifact-migrator fs-jail migrate integration`

### `TSK-083-07`: Native PDaC v0.3 Authoring for `083` (`TERM-083-*`, `LC-083-*`, `SB-083-*` with `[COVERS: ...]`) & Root (`138`) + `sentinel-core` (`8`) Migration & Recite
- **Mode**: `HUMAN_REVIEW_PLAN` 🟡 | **Components**: `CMP-083-PDAC-V03-ENGINE`, `CMP-053-MIGRATE-ENGINE`, `CMP-CLI`
- **Scope**: Author native PDaC v0.3 domain and behaviour artifacts (`TERM-083-*` under `product/domain/terms/`, `LC-083-*` under `product/domain/lifecycles/` with 4-role topology and single-polarity `[<STATE-ID> -> NOMINAL | FAIL]` tags, and `SB-083-*` under `product/behaviours/` declaring `[COVERS: NOMINAL]` and `[COVERS: FAIL-1]`..`[COVERS: FAIL-4]` under `## Intent` and covering `LC-083-*` transitions), migrate `UC-083-PDAC-V03-CORE`, `BR-083-01`..`02`, `FR-083-01`..`05`, `SEC-REQ-083-01`..`03`, and `PRIV-REQ-083-01` natively outside `pdac-v5-ratchet.json` (`0` `*-083-*` entries), execute `aisdlc migrate` + `aisdlc pdac recite` across the **`138` pre-`CHG-083` root artifacts** (writing root `pdac-v5-ratchet.json` with `48` legacy `UC-*` on `AISDLC004` and `79` legacy requirements on `AISDLC008`), and execute `aisdlc migrate -r examples/sentinel-core` + `aisdlc pdac recite -r examples/sentinel-core` across the **`8` `examples/sentinel-core/` governed artifacts** (writing `examples/sentinel-core/pdac-v5-ratchet.json` with `1` `UC-*` and `3` requirements) so all `25` post-`083` root `SEC-REQ-*`, `3` post-`083` root `PRIV-REQ-*`, and `1` example `SEC-REQ-*` pass with `0` PDaC errors.
- **files-touched**:
  - `pdac-v5-ratchet.json`
  - `examples/sentinel-core/pdac-v5-ratchet.json`
  - `product`
  - `security`
  - `privacy`
  - `specs/product`
  - `specs/security`
  - `specs/privacy`
  - `examples/sentinel-core`
- **Verification**: `npx aisdlc verify schemas && npx aisdlc verify pdac && npx aisdlc verify privacy && pnpm run verify:example`

### `TSK-083-08`: Executable BDD Step Definitions, CLI & MCP E2E Suites & Full 12-Gate + `verify:example` Sign-Off
- **Mode**: `AUTONOMOUS` 🟢 | **Components**: `CMP-083-PDAC-V03-ENGINE`, `CMP-053-MIGRATE-ENGINE`, `CMP-CLI`, `CMP-MCP-SERVER`
- **Scope**: Implement executable BDD step definitions in `tests/steps/` and CLI/MCP E2E integration suites covering `@UC-083-PDAC-V03-CORE`, `@FR-083-01`..`05`, `@SEC-REQ-083-01`..`03`, `@PRIV-REQ-083-01`, and `@CHG-083-PDAC-V03-CORE` (Happy Path, Sad Path, Boundary Values across `aisdlc verify pdac --json`, `aisdlc verify schemas`, `aisdlc pdac recite`, `aisdlc migrate`, `aisdlc check --fix`, `sdd_check_fix`, and `verify_pdac`), rebuild `@aisdlc/core`, `@aisdlc/cli`, and `@aisdlc/mcp`, confirm AST complexity compliance (`verify:quality`), and pass all 12 Quality Gates (`pnpm run verify:all`) plus `pnpm run verify:example`.
- **files-touched**:
  - `packages/core/src/index.ts`
  - `packages/cli/src/index.ts`
  - `packages/mcp/src/tools/lifecycle.ts`
  - `packages/mcp/src/tools/verification.ts`
  - `tests/steps`
  - `tests/unit/pdac`
  - `tests/integration`
- **Verification**: `pnpm run verify:all && pnpm run verify:example`

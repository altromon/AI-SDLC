---
id: ADR-098-ARCHITECTURE-VERIFICATION-GATE-AND-STRICT-ARC42-SCHEMAS
type: architecture-decision-record
title: Dedicated Architecture Verification Gate 15, Strict v7 arc42 Closed Schemas, B6-R2 Evidence Contract, and v6-to-v7 Migration Guide
status: proposed
version: 1.0.0
schema-version: '1.0'
deciders:
  - agent-system-architect
  - ACT-TECH-LEAD
  - ACT-HUMAN-ENGINEER
decision-date: '2026-12-30'
affects-components:
  - CMP-CORE
  - CMP-CLI
  - CMP-MCP-SERVER
  - CMP-083-PDAC-V03-ENGINE
supersedes: null
superseded-by: null
citations:
  - id: UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
    digest: sha256:bf1ea824a353e54fa7df86b34ca8808ce38166c23c3e594bdfe1ac09c7d02520
  - id: LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE
    digest: sha256:776ff6724a30f6c941fd8d945f2e9fc84871d5d3dcc75a9f8d039829f33cd107
  - id: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
    digest: sha256:d0e2082df98a1dd8008f9c6ccc277ab45b86f91fca9bb00ffb723e41d848f083
  - id: SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY
    digest: sha256:3dfe6c7d274812c412e7e742cafd19f1998b39e2e4e643818d50236af976ea44
  - id: PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION
    digest: sha256:31a82e0c07ad9d6edce249eb9aaa1ff7ee5afb53e5d9bb5668a4512225956bd0
verification:
  - id: ARCH-VER-ADR-098-01
    kind: fitness-function
    rule: "Gate 15 enforces strict v7 arc42 closed schemas, verification[] linkage, B6-R2 evidence precision, and component boundary fitness."
    verified-by-tests:
      - packages/core/tests/architecture-verification.spec.ts
      - packages/cli/tests/verify-architecture-gate.spec.ts
---

# ADR-098: Dedicated Architecture Verification Gate 15, Strict v7 arc42 Closed Schemas, B6-R2 Evidence Contract, and v6-to-v7 Migration Guide

## 1. Context and Problem Statement
Through AI-SDLC v6.4.0, product requirements (`FR-*`, `SB-*`, `LC-*`, `SEC-REQ-*`, `PRIV-REQ-*`) were cryptographically verified against automated tests and `reports/verification-evidence.json`, whereas arc42/NAF v4 architecture artifacts (`architecture/`, `docs/architecture/`, `specs/architecture/`) had four systemic verification blind spots:
1. Only 3 of the 13 arc42 artifact types (`introduction-and-goals`, `component`, `adr`) had closed JSON Schemas in `schemas/architecture/`, leaving the 10 `full` arc42 sections unvalidated by Gate 8 (`aisdlc verify schemas`).
2. Making `verification[]` and `CMP-*` `architecture-boundaries` optional—or preserving legacy exemptions such as `type: adr`—creates a permanent silent bypass vector (`ABUSE-098-01`), allowing new or existing architecture documents to omit verification rules and escape automated checking.
3. Embedding architecture coverage inside Gate 2 (`verify traceability`) and Gate 4 (`verify testing`) duplicates execution, muddles gate ownership, and lacks a first-class CLI/MCP command for deterministic architecture auditing.
4. `schemas/product/verification-evidence.schema.json` referenced `#/$defs/citationRecord` (which restricts `id` to `#/$defs/productArtifactId` and rejects canonical architecture IDs such as `ARCH-INTRO-*`, `CMP-*`, `ADR-*`), and file-wide evidence tracking risked partial-pass masking (`B6-R2`) if a passing anchored citation (`anchor: check-A`) satisfied an unverified sibling check (`check-B`) on the same architecture document.

## 2. Evaluated Architectural Options
- **Option 1: Additive v6.x Minor Release with Optional `verification[]`, Optional `architecture-boundaries`, and Embedded Gate 2/4 Execution**: Rejected by the Product Owner. Leaves legacy blind spots intact, allows silent omission bypasses, and duplicates architecture verification across `verify traceability` and `verify testing`.
- **Option 2 (Selected): Breaking v7.0.0 Major Release (`profile: major`, SemVer `6.4.0 -> 7.0.0`) with Mandatory Closed v7 arc42 Schemas (Gate 8), Dedicated Gate 15 (`aisdlc verify architecture` + MCP `verify_architecture`), `B6-R2` Closed Anchored Evidence Contract, Self-Dogfooding Migration, and Manual v6 → v7 Migration Guide**.

## 3. Decision
We adopt **Option 2** across `CMP-CORE`, `CMP-083-PDAC-V03-ENGINE`, `CMP-CLI`, and `CMP-MCP-SERVER` with zero new third-party dependencies:

### 3.1 Breaking v7 Closed arc42 Schemas (`SemVer 6.4.0 -> 7.0.0`, Zero Legacy Exemptions — Gate 8)
- All **13 closed Draft 2020-12 JSON Schemas** (`additionalProperties: false`) in `schemas/architecture/`—the 3 `minimal` schemas (`introduction-and-goals.schema.json`, `component.schema.json`, `adr.schema.json`) plus the 10 `full` arc42 schemas (`architecture-constraints.schema.json`, `context-and-scope.schema.json`, `solution-strategy.schema.json`, `level-1-whitebox.schema.json`, `runtime-view.schema.json`, `deployment-view.schema.json`, `cross-cutting-concepts.schema.json`, `quality-requirements.schema.json`, `risks-and-technical-debt.schema.json`, `glossary.schema.json`)—MUST strictly **require** `verification[]` (`minItems: 1`).
- Non-runtime architectural sections (e.g., Glossary or organizational constraints) satisfy required `verification[]` via an explicit `kind: non-executable` entry carrying a required non-empty printable `rationale` (enforced via Draft 2020-12 `if/then` and runtime validation).
- `schemas/architecture/component.schema.json` (`CMP-*`) MUST strictly **require** `architecture-boundaries` (`source-paths`, optional `allowed-dependencies`, optional `forbidden-dependencies`) on every executable component (`implementation-type` in `["service", "dll", "function"]`) via Draft 2020-12 `if/then`, AND MUST enforce via Draft 2020-12 `if/then` that `implementation-type: "composite"` requires `level: 1` (logical containers without standalone source code cannot be disguised as Level 2/3 components). `architecture-boundaries` remains optional on `composite` Level-1 logical containers (when declared on a `composite` `CMP-*`, it MUST still satisfy the closed schema and is enforced fail-closed by Gate 15).
- Zero legacy exemptions are permitted: `adr.schema.json` and `TYPE_TO_SCHEMA_MAP` enforce canonical `type: architecture-decision-record` and reject legacy `type: adr`, and Gate 8 (`verifyArtifactsSchemas`) + standalone Gate 15 (`architecture-verification.ts`) fail closed on any architecture file under `architecture/`, `docs/architecture/`, or `specs/architecture/` (excluding templates) with missing/malformed YAML frontmatter, missing `id`, or unmapped/legacy `type`.

### 3.2 Dedicated Quality Gate 15 (`aisdlc verify architecture` + MCP `verify_architecture`)
- Architecture verification coverage and fresh-disk `code-graph` component boundary fitness are isolated into a dedicated **Quality Gate 15**:
  - **CLI**: `aisdlc verify architecture` (and root script `pnpm run verify:architecture`, plus `'verify:architecture': 'aisdlc verify architecture'` in `STANDARD_AISDLC_SCRIPTS`), orchestrated inside `aisdlc verify all` (`collectSyncNonAsyncGates` and `VERIFY_ALL_GATES_LIST` item `15`) and pre-flight `aisdlc check` (`collectPreflightGates`).
  - **MCP**: `verify_architecture` registered in `packages/mcp/src/tools/verification.ts` (and wired into composite `verify({ profile: "full" })` via `packages/mcp/src/tools/composite-gates.ts` `runExtendedGates`), executed strictly through `executeSecuredTool` with strict canonical `baseRoot` / explicit non-empty `allowedRoots` confinement (never default-open external roots) and fixed sanitized rejection responses leaking zero raw caller paths or raw `assertConfinedPath`/`assertWithinRoot` `err.message` in responses or audit logs (`PRIV-REQ-098-01`).
  - **Clean Decoupling**: Gate 2 (`verify traceability`) and Gate 4 (`verify testing`) do NOT execute `verifyArchitectureCoverage`, eliminating duplicate execution and preserving crisp single-responsibility gate ownership.
- Gate 15 dynamically discovers only instantiated architecture files under `architecture/`, `docs/architecture/`, and `specs/architecture/` (so `minimal` repositories are not penalized for uninstantiated `full` sections), enforcing fail-closed test linkage, exact anchored/unanchored passing evidence, non-blank `non-executable` rationales, and fresh-disk uncached `code-graph` boundary checks (including `MAX_INDEX_FILES` truncation fail-closed, parent-relative `../` imports, `reexports`, `require()`, dynamic `import()`, `NoSubstitutionTemplateLiteral`, zero-matched `source-paths`, and `allowed-dependencies: []`).

### 3.3 `B6-R2` Closed Evidence Target & Anchored Anti-Masking Contract
- `schemas/product/common.schema.json` introduces two closed definitions while leaving `#/$defs/productArtifactId` and `#/$defs/citationRecord` completely unchanged:
  - `#/$defs/evidenceTargetId`: accepts `ACT|JRN|UC|BR|TERM|BC|FR|QR|CON|SB|LC|SEC-REQ|PRIV-REQ|ARCH-INTRO|ARCH-CONSTR|ARCH-CTX|ARCH-STRAT|ARCH-L1|CMP|ARCH-RUN|ARCH-DEP|ARCH-CROSS|ADR|ARCH-QUAL|ARCH-RISK|ARCH-GLOSS` followed by `-[A-Z0-9]+(-[A-Z0-9]+)*`.
  - `#/$defs/evidenceCitationRecord`: closed object (`additionalProperties: false`, `required: ["id", "digest"]`, optional `anchor: #/$defs/citationAnchor`) with `id` referencing `#/$defs/evidenceTargetId`.
- `schemas/product/verification-evidence.schema.json` points `results[].citations.items.$ref` to `urn:aisdlc:schema:product:common:v1alpha2#/$defs/evidenceCitationRecord`.
- In `verifyVerificationEvidenceWithTargets` (`packages/core/src/pdac/validators-citations-evidence.ts`), a passing fresh-digest citation inserts `cit.id` into file-wide `passedTargetIds` **ONLY** when unanchored (`!cit.anchor`). Anchored citations (`cit.anchor` present) populate **ONLY** `passedCheckAnchors.get(cit.id)` and NEVER `passedTargetIds`, preventing a single passing anchored check (`anchor: check-A`) from masking an unverified sibling check (`check-B`) on the same architecture document.

### 3.4 v6 → v7 Migration Guide (Manual Steps for External Projects)
> **Scope Note**: Automated `aisdlc migrate` transformation of external v6 architecture artifacts is explicitly **out of scope** for `CHG-098` (`v7.0.0`). Older projects upgrading from AI-SDLC `v6.x` to `v7.0.0` MUST update their architecture artifacts manually following the five steps below:

1. **Inventory Instantiated Architecture Artifacts**:
   - Locate all Markdown architecture documents under `architecture/`, `docs/architecture/`, and `specs/architecture/`. Only instantiated files are audited; `minimal` repositories do not need to create uninstantiated `full` arc42 sections.
2. **Normalize Legacy Types & Closed Frontmatter Fields**:
   - Replace any legacy `type: adr` frontmatter with canonical `type: architecture-decision-record`.
   - Confirm every instantiated `full` arc42 document declares its canonical `type`, `arc42-section`, `naf-perspective`, `version`, and allowed properties defined in `schemas/architecture/*.schema.json` (removing unmodeled keys rejected by `additionalProperties: false`).
3. **Author Required `verification[]` Contracts (`minItems: 1`) on Every Architecture Document**:
   - For every executable architectural constraint, invariant, or decision, add a `verification[]` entry with a stable `id` (e.g., `VER-CMP-001`), `kind` (`fitness-function | contract-test | e2e | bdd | infra-test | performance`), non-blank `rule`, and optional `verified-by-tests` workspace-relative POSIX test paths (or reference the check/artifact ID in `.feature` tags or automated test files on token boundaries).
   - For non-runtime sections (such as Glossary or organizational constraints), add a `verification[]` entry with `kind: non-executable` and a concise, auditable non-blank `rationale`.
4. **Author Required `architecture-boundaries` on Every Executable `CMP-*`**:
   - For every `CMP-*` with `implementation-type` in `service | dll | function`, add `architecture-boundaries` containing non-empty `source-paths` globs (matching at least one workspace source file), plus `allowed-dependencies` and/or `forbidden-dependencies` safe relative globs (`<= 256` chars, `<= 64` items, `<= 2` `**` segments per pattern, `<= 4` `*` per segment, no `..`, `\`, `.git`, or `{...}`).
   - `composite` Level-1 logical containers without standalone source code may omit `architecture-boundaries` (if declared, their `source-paths` must match at least one file and conform fail-closed).
5. **Emit Fresh Verification Evidence & Run Gate 8 + Gate 15**:
   - Run your automated test/BDD suite to emit fresh `reports/verification-evidence.json` citing canonical architecture artifact IDs (either unanchored for file-wide coverage or with `anchor: <check-id>` for each individual executable check).
   - Run `aisdlc pdac recite` (if citations changed), then verify compliance end-to-end with `aisdlc verify schemas`, `aisdlc verify architecture`, and `aisdlc verify all`.

## 4. Consequences
- **Positive**: Closes all structural, test-linkage, evidence-masking (`B6-R2`), and component-coupling blind spots across both `minimal` and `full` arc42 profiles; establishes crisp separation between Gate 8 (closed schemas), Gate 15 (dynamic architecture coverage + fresh-disk code-graph boundary fitness), Gate 2 (traceability), and Gate 4 (product/task testing); and dogfoods every rule across this repository and `examples/sentinel-core`.
- **Trade-offs**: Breaking major release (`6.4.0 -> 7.0.0`) requires existing v6 repositories to manually add `verification[]` (all architecture docs) and `architecture-boundaries` (executable `CMP-*`) and normalize legacy `type: adr` following Section 3.4 before upgrading.

---
id: DESIGN-CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE
type: spec-design
change-id: CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE
title: "Technical Design: Architecture Verification Coverage for Minimal and Full arc42"
version: "1.0.0"
schema-version: "1.0"
handoff: "HOF-CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE"
architecture-component: "CMP-083-PDAC-V03-ENGINE"
enclave: "SEC-ENC-DMZ"
status: draft
pdac-scope: cited
contracts:
  - component: "CMP-083-PDAC-V03-ENGINE"
    interface: "ArchitectureSchemaRegistry"
    methods:
      - "TYPE_TO_SCHEMA_MAP"
      - "inferArtifactTypeFromId"
      - "verifyArtifactsSchemas"
      - "getArchitectureTemplates"
      - "STARTER_SCHEMAS_MAP"
  - component: "CMP-083-PDAC-V03-ENGINE"
    interface: "ArchitectureVerificationEngine"
    methods:
      - "discoverArchitectureArtifacts"
      - "validateBoundaryGlobPattern"
      - "matchSafeGlob"
      - "buildCodeGraphDocumentSync"
      - "evaluateArchitectureVerificationEntries"
      - "evaluateComponentBoundaries"
      - "verifyArchitectureCoverage"
  - component: "CMP-083-PDAC-V03-ENGINE"
    interface: "ArchitectureGateIntegrators"
    methods:
      - "verifyTestingCoverage"
      - "verifyTraceability"
      - "verifyVerificationEvidenceFile"
      - "buildTestingViolations"
      - "buildTraceabilityViolations"
  - component: "CMP-083-PDAC-V03-ENGINE"
    interface: "ArchitectureDirectiveSynchronizer"
    methods:
      - "SPECIALIZED_AGENT_TEMPLATES"
      - "renderAntigravityAgentFile"
citations:
  - id: UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
    digest: sha256:d73577b136fc2c15202553f00c3e7205759eaf3f4412d0e11c23cafc88850291
    comment: Primary use case.
  - id: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
    digest: sha256:2a25854e19ca202d569b9f9b993caf371c3984fb584a2b924d7b693e11c5b92c
    comment: Functional requirements for schemas, dynamic coverage, boundaries, and directive sync.
  - id: SB-098-NOMINAL-ARCHITECTURE-VERIFICATION-COVERAGE
    digest: sha256:75718e15d89424a1ec806a2e56fd73ec82fe7a071b30ae4107b0da501a28fde8
    comment: Nominal architecture verification contract.
  - id: SB-098-FAIL-ARCHITECTURE-VERIFICATION-GAPS
    digest: sha256:d3ae04e8d7f5b58795fcfa4cac3c7e30cd14c3aa3c5717b2a66397157f9ea37e
    comment: Fail-closed gap detection contract.
  - id: SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY
    digest: sha256:140fe443f7c265089e412cb98d6e18a461b7e2f5b27f93c7596490962659fa8a
    comment: Security confinement, ReDoS-safe globs, and single-parser YAML integrity.
  - id: PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION
    digest: sha256:bb6b2fdabb4e1b2408790569ee2d704995bdb4f695d93fbfc5d6b67ebb1232b1
    comment: Data minimization and workspace-relative POSIX path normalization.
  - id: CMP-083-PDAC-V03-ENGINE
    digest: sha256:dc96929057dcbbbd750a2ad80b3aad08973accc1ff4870acd614bda8bb984246
    comment: Existing Level 2 verifier/schema component extended per YAGNI.
---

# Technical Design: CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE

## 1. Architectural Mapping & YAGNI Reuse
Maps strictly to existing Level 2 component `CMP-083-PDAC-V03-ENGINE` (`specs/architecture/CMP-083-PDAC-V03-ENGINE.md`, child of `CMP-CORE`, enclave `SEC-ENC-DMZ`), reusing `packages/core/src/code-graph/` (`CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS`) as a driven dependency without creating speculative new `CMP-*` components. Satisfies `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE`, `FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001`, `SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY`, and `PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION`.

| Layer / Module | Target Files | Responsibility |
| :--- | :--- | :--- |
| Closed JSON Schemas (13 arc42) | `schemas/architecture/*.schema.json` (3 updated minimal + 10 new full) | Backward-compatible optional `verification[]` across all 13 sections, optional `architecture-boundaries` on `component.schema.json`, `additionalProperties: false`, Draft 2020-12 `if/then` non-empty `rationale` on `kind: non-executable`, and cardinality/length caps (`<= 64` items, `<= 256` chars). |
| Schema & Template Registries | `packages/core/src/verifiers/schemas.ts`, `packages/core/src/init/starter-schemas.ts`, `packages/core/src/init/architecture-templates.ts`, `templates/architecture/*.template.md` | Register all 13 arc42 types/aliases in `TYPE_TO_SCHEMA_MAP`, `PREFIX_TAXONOMY`, and `STARTER_SCHEMAS_MAP`; harden `verifyArtifactsSchemas` to fail closed on malformed/poisoned YAML frontmatter; synchronize starter templates. |
| Core Verification Engine | `packages/core/src/verifiers/architecture-verification.ts`, `packages/core/src/code-graph/sync-index.ts`, `packages/core/src/types/index.ts` | Confined `docs/architecture/` + `specs/architecture/` discovery, hardened single-parser YAML reuse (`parseSafeYamlFrontmatter`), linear-time ReDoS-safe glob validator/matcher (`validateBoundaryGlobPattern`, `matchSafeGlob`), lazy synchronous code-graph document builder (`buildCodeGraphDocumentSync`), executable `verification[]` test linkage & active evidence check, `non-executable` rationale validation, `CMP-*` boundary fitness check, and POSIX workspace-relative bounded diagnostics. |
| Gate & Reporting Integrators | `packages/core/src/verifiers/testing-coverage.ts`, `packages/core/src/verifiers/traceability.ts`, `packages/core/src/pdac/validators-citations-evidence.ts`, `packages/core/src/index.ts`, `packages/cli/src/commands/verify.ts`, `packages/mcp/src/tools/verification.ts` | Wire `verifyArchitectureCoverage` into `verifyTestingCoverage` and `verifyTraceability`, allow the 13 arc42 types in `EVIDENCE_ALLOWED_TARGET_KINDS` and `indexCrossLayerTargets`, surface architecture verification results in Markdown reports, CLI text/`--json`, and MCP responses without leaking host paths or raw content. |
| Specialist Directives & Process | `.agent/agents/{agent-system-architect,agent-qa-engineer,agent-auditor,agent-adversary}.md`, `packages/core/src/init/agent-templates.ts`, `process/05_architecture_arc42_nafv4.md` | Align architect authoring, QA RED test translation, and Checkpoint 1/2 auditor/adversary verification directives across `minimal` and `full` arc42 profiles. |

### 1.1 Component Interaction & Runtime Sequence (Mermaid)

```mermaid
flowchart LR
    CLI["@aisdlc/cli verify.ts\n& @aisdlc/mcp verification.ts"] --> SCH["verifiers/schemas.ts\n(13 closed arc42 schemas)"]
    CLI --> TST["verifiers/testing-coverage.ts"]
    CLI --> TRC["verifiers/traceability.ts"]
    TST --> AVC["verifiers/architecture-verification.ts\n(confined discovery, linear glob,\nverification[] & boundary fitness)"]
    TRC --> AVC
    AVC --> YAML["pdac/yaml-frontmatter.ts\n(single hardened parser)"]
    AVC --> CG["code-graph/sync-index.ts +\nimport-resolver.ts\n(lazy bounded boundary graph)"]
    AVC --> EV["pdac/validators-citations-evidence.ts\n(active evidence cross-check)"]
```

```mermaid
sequenceDiagram
    participant Caller as verify testing / verify traceability
    participant AVC as architecture-verification.ts
    participant YAML as parseSafeYamlFrontmatter
    participant CG as code-graph (sync-index + import-resolver)
    participant EV as verification-evidence.json

    Caller->>AVC: verifyArchitectureCoverage(rootDir, { testMap, featureTagMap, enforceEvidence })
    AVC->>AVC: discoverArchitectureArtifacts(rootDir) [docs/architecture + specs/architecture only, realpath + no symlinks/.git]
    loop Each instantiated architecture file
        AVC->>YAML: parseSafeYamlFrontmatter(content, relPosixPath)
        alt Malformed / Poisoned YAML
            AVC-->>AVC: record INVALID_FRONTMATTER (fail closed)
        else Valid Frontmatter
            AVC->>AVC: evaluateArchitectureVerificationEntries(...) [test linkage, active evidence, non-empty rationale]
            opt CMP-* with architecture-boundaries
                AVC->>AVC: validateBoundaryGlobPattern(...) [len<=256, items<=64, linear anti-ReDoS, no ../ or .git]
                AVC->>CG: buildCodeGraphDocumentSync(rootDir) [lazy, once per run]
                AVC->>CG: evaluateComponentBoundaries(...) [reject 0-match source-paths, forbidden, out-of-allowed imports]
            end
        end
    end
    opt enforceEvidence && executable entries exist
        AVC->>EV: verify active passing citation for architecture artifact/check ID
    end
    AVC-->>Caller: ArchitectureVerificationResult (POSIX relative paths + bounded safe metadata only)
```

## 2. Contracts & Modular Helper Decomposition (Contract-Only)
Every new or modified function MUST adhere strictly to `quality-policy.yaml`: `CC <= 10`, `Cognitive <= 15`, `LOC <= 40`, and `MI >= 50`.

### 2.1 Closed JSON Schemas & Registry (`TSK-098-01`)
All 13 schemas under `schemas/architecture/` declare `"$schema": "https://json-schema.org/draft/2020-12/schema"` and `"additionalProperties": false`:

| # | Profile | Schema File | `type` Value(s) | ID Prefix Pattern | `arc42-section` |
| :-: | :---: | :--- | :--- | :--- | :---: |
| 1 | `minimal` | `introduction-and-goals.schema.json` | `architecture-introduction` | `^ARCH-INTRO-[A-Z0-9]+(-[A-Z0-9]+)*$` | `1` |
| 2 | `full` | `architecture-constraints.schema.json` | `architecture-constraints` | `^ARCH-CONSTR-[A-Z0-9]+(-[A-Z0-9]+)*$` | `2` |
| 3 | `full` | `context-and-scope.schema.json` | `context-and-scope` | `^ARCH-CTX-[A-Z0-9]+(-[A-Z0-9]+)*$` | `3` |
| 4 | `full` | `solution-strategy.schema.json` | `solution-strategy` | `^ARCH-STRAT-[A-Z0-9]+(-[A-Z0-9]+)*$` | `4` |
| 5 | `full` | `level-1-whitebox.schema.json` | `building-blocks-level-1` \| `level-1-whitebox` | `^ARCH-L1-[A-Z0-9]+(-[A-Z0-9]+)*$` | `5` |
| 6 | `minimal` | `component.schema.json` | `component` | `^CMP-[A-Z0-9]+(-[A-Z0-9]+)*$` | `5` (opt) |
| 7 | `full` | `runtime-view.schema.json` | `runtime-view` | `^ARCH-RUN-[A-Z0-9]+(-[A-Z0-9]+)*$` | `6` |
| 8 | `full` | `deployment-view.schema.json` | `deployment-view` | `^ARCH-DEP-[A-Z0-9]+(-[A-Z0-9]+)*$` | `7` |
| 9 | `full` | `cross-cutting-concepts.schema.json` | `cross-cutting-concepts` | `^ARCH-CROSS-[A-Z0-9]+(-[A-Z0-9]+)*$` | `8` |
| 10 | `minimal` | `adr.schema.json` | `architecture-decision-record` | `^ADR-[0-9]{3,4}(-[A-Z0-9]+)*$` | `9` (opt) |
| 11 | `full` | `quality-requirements.schema.json` | `quality-requirements` | `^ARCH-QUAL-[A-Z0-9]+(-[A-Z0-9]+)*$` | `10` |
| 12 | `full` | `risks-and-technical-debt.schema.json` | `risks-and-technical-debt` | `^ARCH-RISK-[A-Z0-9]+(-[A-Z0-9]+)*$` | `11` |
| 13 | `full` | `glossary.schema.json` | `architecture-glossary` \| `glossary` | `^ARCH-GLOSS-[A-Z0-9]+(-[A-Z0-9]+)*$` | `12` |

- **Optional `verification[]` Schema Contract (shared across all 13 schemas, self-contained `$defs`)**:
  - `items`: closed object (`additionalProperties: false`), `required: ["id", "kind", "rule"]`.
  - `id`: `^[A-Z][A-Z0-9]+(-[A-Z0-9]+)+$`.
  - `kind`: enum `["fitness-function", "contract-test", "e2e", "bdd", "infra-test", "performance", "non-executable"]`.
  - `rule`: non-blank string (`minLength: 3`, `pattern: "\\S"`).
  - `verified-by-tests`: optional array (`minItems: 1`, `maxItems: 64`, `uniqueItems: true`) of safe relative path strings (`minLength: 1`, `maxLength: 256`, no `..`, no leading `/`, no Windows drive prefix, no control chars).
  - `rationale`: optional string (`minLength: 1`, `pattern: "[^\\s\\u0000-\\u001f\\u007f]"`), **required** via Draft 2020-12 `if/then` whenever `kind === "non-executable"`.
- **Optional `architecture-boundaries` Schema Contract (`schemas/architecture/component.schema.json` only)**:
  - Closed object (`additionalProperties: false`), `required: ["source-paths"]`.
  - `source-paths`: array (`minItems: 1`, `maxItems: 64`, `uniqueItems: true`) of strings (`minLength: 1`, `maxLength: 256`).
  - `allowed-dependencies` / `forbidden-dependencies`: optional arrays (`maxItems: 64`, `uniqueItems: true`) of strings (`minLength: 1`, `maxLength: 256`).
- **Optional `citations` Property**: Included across all 13 schemas (matching `component.schema.json`) so PDaC cryptographic citations validate uniformly on every arc42 artifact.
- **Registry & Hardening (`packages/core/src/verifiers/schemas.ts`)**:
  - Register all 13 types (plus `level-1-whitebox` and `glossary` aliases) in `TYPE_TO_SCHEMA_MAP` and their prefixes (`ARCH-CONSTR-`, `ARCH-CTX-`, `ARCH-STRAT-`, `ARCH-L1-`, `ARCH-RUN-`, `ARCH-DEP-`, `ARCH-CROSS-`, `ARCH-QUAL-`, `ARCH-RISK-`, `ARCH-GLOSS-`) in `PREFIX_TAXONOMY`.
  - Mirror all 13 schemas in `packages/core/src/init/starter-schemas.ts` (`STARTER_SCHEMAS_MAP`).
  - Update `evaluateArtifactFile` in `schemas.ts`: when a Markdown file starts with `---` frontmatter delimiters and `parseSafeYamlFrontmatter` fails (`res.ok === false`), emit an explicit fail-closed `ArtifactSchemaViolation` (with workspace-relative POSIX path and RFC 6901 field pointer when present, never raw scalar values) instead of silently returning `null`.
  - Update `templates/architecture/*.template.md` and `packages/core/src/init/architecture-templates.ts` (`getArchitectureTemplates`) with commented/example `verification[]` (and `architecture-boundaries` on `component.template.md`) aligned with the 13 closed schemas.

### 2.2 Core Engine Types & Contracts (`TSK-098-02`)
Added to `packages/core/src/types/index.ts`:
- `ArchitectureVerificationKind = 'fitness-function' | 'contract-test' | 'e2e' | 'bdd' | 'infra-test' | 'performance' | 'non-executable'`
- `ArchitectureVerificationEntry`: `{ id: string; kind: ArchitectureVerificationKind; rule: string; 'verified-by-tests'?: string[]; rationale?: string }`
- `ComponentArchitectureBoundaries`: `{ 'source-paths': string[]; 'allowed-dependencies'?: string[]; 'forbidden-dependencies'?: string[] }`
- `ArchitectureViolationCode`:
  - `'INVALID_FRONTMATTER'` | `'INVALID_VERIFICATION_CONTRACT'` | `'MISSING_NON_EXECUTABLE_RATIONALE'` | `'UNSAFE_PATH_REFERENCE'` | `'MISSING_TEST_LINKAGE'` | `'MISSING_VERIFICATION_EVIDENCE'` | `'UNSAFE_BOUNDARY_GLOB'` | `'ZERO_MATCH_SOURCE_PATHS'` | `'FORBIDDEN_DEPENDENCY_IMPORT'` | `'DISALLOWED_DEPENDENCY_IMPORT'`
- `ArchitectureVerificationViolation`:
  - `{ code: ArchitectureViolationCode; artifactId: string; artifactType: string; file: string; ruleKind: 'frontmatter' | 'verification' | 'architecture-boundaries'; checkId?: string; jsonPointer?: string; sourceFile?: string; targetImport?: string; message: string }`
- `ArchitectureArtifactAuditItem`:
  - `{ id: string; type: string; file: string; executableChecks: number; verifiedExecutableChecks: number; nonExecutableChecks: number; boundaryRulesChecked: number; matchedSourceFiles: number; status: 'COMPLIANT' | 'FAILED'; violations: ArchitectureVerificationViolation[] }`
- `ArchitectureVerificationResult`:
  - `{ success: boolean; evaluatedArtifacts: number; compliantArtifacts: number; failedArtifacts: number; artifacts: ArchitectureArtifactAuditItem[]; violations: ArchitectureVerificationViolation[] }`

Module `packages/core/src/verifiers/architecture-verification.ts` & `packages/core/src/code-graph/sync-index.ts`:
- `discoverArchitectureArtifacts(rootDir: string): Array<{ relPath: string; fullPath: string; unsafeReason?: string }>`:
  - Scans ONLY `<rootDir>/docs/architecture/` and `<rootDir>/specs/architecture/` (skipping `templates/` and `*.template.md`), canonically sorted.
  - Verifies every directory and Markdown entry with `fs.lstatSync` + `isSafeWithinRoot(fullPath, realRoot)` + `.git/` denylist; any symlink escaping `repoRoot` is recorded as `unsafeReason` (never followed or read) so discovery fails closed without leaking the resolved external target path.
- `validateBoundaryGlobPattern(rawPattern: string): { valid: boolean; normalized?: string; reason?: string }`:
  - Enforces `SEC-REQ-098-01` bounds: non-empty, `length <= 256`, no `\0` or control chars, no leading `/`, no Windows drive/UNC prefix (`/^[A-Za-z]:/`, `^\\\\`, `^//`), no `..` segment, no `.git` segment, no `{` / `}` brace expansion, no extglob (`?(`, `*(`, `+(`, `@(`, `!(`), no adjacent `**/**`, and at most `4` `*` wildcards per path segment.
- `matchSafeGlob(normalizedPattern: string, relPosixPath: string): boolean`:
  - Deterministic iterative two-pointer segment & character matcher (zero dynamic `RegExp` construction from untrusted input -> linear `O(n * m)` worst case, mathematically immune to ReDoS).
- `buildCodeGraphDocumentSync(repoRoot: string): CodeGraphDocument` (`packages/core/src/code-graph/sync-index.ts`):
  - Reuses `collectSourceFiles`, `assertConfinedPath`, `extractTsImports`/`extractTsReexports`/`extractTsSymbols`, and a shared synchronous `extractPolyglotFileSync` helper extracted from `PolyglotFallbackAdapter` (zero duplicated parser logic, bounded by `CODE_GRAPH_LIMITS.MAX_INDEX_FILES` and `MAX_FILE_BYTES`).
  - Reads `.aisdlc/cache/code-graph.json` synchronously when confined and fresh (with prototype-pollution rejection) to avoid redundant parsing.
- `evaluateArchitectureVerificationEntries(artifact, rootDir, context): ArchitectureVerificationViolation[]`:
  - Validates `verification[]` entries using the already-parsed frontmatter object from `parseSafeYamlFrontmatter`.
  - For `kind === 'non-executable'`: rejects absent, blank, or control-character-only `rationale` (`MISSING_NON_EXECUTABLE_RATIONALE`) without echoing raw `rationale` text.
  - For executable kinds: validates every explicit `verified-by-tests` path via `assertConfinedPath` + `isSafeWithinRoot` + `.git/` denylist + existence as a regular file + presence of `entry.id` or `artifact.id` reference inside the test/`.feature` file; when `verified-by-tests` is omitted, checks `reqToTestsMap` / `featureTagMap` + `codeTestMap` for `entry.id` or `artifact.id`.
  - When `enforceVerificationEvidence` is active and `passedEvidenceIds` is provided, requires `artifact.id` or `entry.id` to have a passing entry in `reports/verification-evidence.json` (`MISSING_VERIFICATION_EVIDENCE`).
- `evaluateComponentBoundaries(artifact, boundaries, rootDir, graphContext): { violations: ArchitectureVerificationViolation[]; matchedFiles: number }`:
  - Validates `source-paths`, `allowed-dependencies`, `forbidden-dependencies` cardinality (`<= 64`) and each glob via `validateBoundaryGlobPattern` (`UNSAFE_BOUNDARY_GLOB`).
  - Matches `source-paths` strictly against `Object.keys(doc.nodes)` (already confined workspace-relative POSIX paths). If `matchedFiles.length === 0`, fails closed (`ZERO_MATCH_SOURCE_PATHS`).
  - For each matched source file `s`, computes outgoing workspace targets via `resolveImportTargets` + `resolveSameNamespaceCsharpTargets` (excluding self-loops `t === s`).
  - Flags `FORBIDDEN_DEPENDENCY_IMPORT` if any resolved target `t` (or unresolved external specifier) matches any `forbidden-dependencies` glob, and flags `DISALLOWED_DEPENDENCY_IMPORT` if any cross-component resolved target `t` (`t` not in matched `source-paths` set) fails to match `allowed-dependencies` when `allowed-dependencies` is declared and non-empty.
- `verifyArchitectureCoverage(rootDir: string, options: ArchitectureVerificationOptions): ArchitectureVerificationResult`:
  - Orchestrates discovery, single-parser YAML validation, `verification[]` auditing, and lazy `code-graph` boundary evaluation (only building `CodeGraphDocument` when at least one `CMP-*` declares `architecture-boundaries`).

### 2.3 Gate, Evidence & CLI/MCP Integration (`TSK-098-03`)
- **`packages/core/src/verifiers/testing-coverage.ts`**:
  - Invokes `verifyArchitectureCoverage(rootDir, ...)` inside `verifyTestingCoverage`, passing the scanned `reqToTestsMap` and active evidence state when `options.enforceVerificationEvidence` is enabled.
  - Extends `TestingCoverageResult` with optional `architectureVerification?: ArchitectureVerificationResult` and folds `!architectureVerification.success` into `result.success`.
  - Appends a compact `## 3. Architecture Verification Coverage` Markdown table (POSIX relative paths and bounded IDs/statuses only) to `reportMarkdown` whenever architecture artifacts are evaluated.
- **`packages/core/src/verifiers/traceability.ts`**:
  - Invokes `verifyArchitectureCoverage(rootDir, ...)` inside `verifyTraceability`, passing `featureTagMap` and `codeTestMap`.
  - Extends `TraceabilityResult` with optional `architectureVerification?: ArchitectureVerificationResult` and folds architecture violation count into `totalIssues` / `result.success`.
  - Appends an architecture verification summary section to `generateTraceabilityReportMarkdown` when architecture artifacts are evaluated, using strictly workspace-relative POSIX paths.
- **`packages/core/src/pdac/validators-citations-evidence.ts`**:
  - Adds the 13 arc42 architecture types to `EVIDENCE_ALLOWED_TARGET_KINDS` and includes `docs/architecture` in `indexCrossLayerTargets` so `reports/verification-evidence.json` can cite architecture artifacts without altering the closed `schemas/product/verification-evidence.schema.json`.
- **`packages/cli/src/commands/verify.ts` & `packages/mcp/src/tools/verification.ts`**:
  - `buildTestingViolations` and `buildTraceabilityViolations` map `result.architectureVerification?.violations` into structured JSON violation items (`type: 'ARCHITECTURE_VERIFICATION'`, `code`, `artifactId`, `file`, `checkId`, `sourceFile`, `targetImport`, `message`), and console printers display concise capped failure summaries.
  - MCP `verify_schemas`, `verify_testing`, and `verify_traceability` inherit all enriched structured results automatically through `executeSecuredTool` DLP sanitization.

### 2.4 Specialist Agent Directives & Process Documentation (`TSK-098-04`)
- Synchronize `.agent/agents/{agent-system-architect,agent-qa-engineer,agent-auditor,agent-adversary}.md`, `packages/core/src/init/agent-templates.ts` (`SPECIALIZED_AGENT_TEMPLATES`, `renderAntigravityAgentFile`), and `process/05_architecture_arc42_nafv4.md`:
  - `agent-system-architect`: Declare `verification[]` checks on instantiated `minimal` and `full` arc42 artifacts and `architecture-boundaries` on `CMP-*` components where enforceable; justify any `kind: non-executable` entry with a concise, auditable `rationale`.
  - `agent-qa-engineer`: Translate every executable `verification[]` entry into failing RED tests (`.feature` tags or automated unit/contract/fitness/E2E tests referencing the check/artifact ID).
  - `agent-auditor` & `agent-adversary`: Audit `verification[]` completeness, reject unjustified `non-executable` escapes, and verify `CMP-*` `architecture-boundaries` in Checkpoints 1 and 2.

## 3. Security, Privacy & Backward-Compatibility Invariants
- **Confinement & Symlink Defense (`SEC-REQ-098-01`, `CWE-22`, `CWE-59`)**: All discovered architecture files, `verified-by-tests` paths, and code-graph source files are confined inside `repoRoot` (`assertConfinedPath` + `fs.lstatSync` symlink check + `isSafeWithinRoot` + `.git/` denylist).
- **ReDoS & Resource Bounds (`SEC-REQ-098-01`, `CWE-1333`, `CWE-400`)**: Glob arrays capped at `<= 64`, pattern length `<= 256`, `<= 4` `*` per segment, zero brace/extglob/backtracking regex compilation; boundary scans run strictly over bounded `code-graph` nodes (`MAX_INDEX_FILES`, `MAX_FILE_BYTES`).
- **Single-Parser YAML & Anti-Spoofing (`SEC-REQ-098-01`, `CWE-776`, `CWE-1321`, `CWE-693`)**: `parseSafeYamlFrontmatter` is the sole YAML parser across `verify schemas`, `verify testing`, and `verify traceability`; malformed/poisoned YAML fails closed in all three gates; `non-executable` requires printable non-whitespace `rationale`; `verified-by-tests` requires existing confined files referencing the check/artifact ID; zero-matched `source-paths` fails closed.
- **Data Minimization (`PRIV-REQ-098-01`, GDPR Art. 5(1)(c)/25)**: Every diagnostic, Markdown report, CLI JSON item, MCP response, and evidence entry emits strictly `repoRoot`-relative POSIX paths and bounded safe structural metadata — zero absolute host paths, OS usernames, resolved symlink targets, source code excerpts, secrets, Git emails, or raw `rationale` prose. `schemas/product/verification-evidence.schema.json` remains closed (`additionalProperties: false`).
- **100% Backward Compatibility**: Existing `minimal` and legacy repositories without `verification[]` or `architecture-boundaries` continue passing `verify schemas`, `verify testing`, and `verify traceability` with zero breaking changes and zero code-graph indexing overhead when no `architecture-boundaries` are declared.

## 4. License Policy Compliance (`license-policy.yaml`)
- Zero new external dependencies introduced.

## 5. Revision History

| Version | Date | Author | Description | Reference |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-30 | agent-system-architect | Contract-first technical design for CHG-098 minimal and full arc42 architecture verification coverage and code-graph boundary fitness | CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE |

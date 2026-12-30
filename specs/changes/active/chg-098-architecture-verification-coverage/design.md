---
id: DESIGN-CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE
type: spec-design
change-id: CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE
title: "Technical Design: Architecture Verification Coverage for Minimal and Full arc42"
version: "1.1.0"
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
      - "resolveTsJsImport"
      - "extractTsImports"
      - "buildCodeGraphDocumentSync"
      - "scanWorkspaceTestsForArchitectureIds"
      - "evaluateArchitectureVerificationEntries"
      - "evaluateComponentBoundaries"
      - "verifyArchitectureCoverage"
  - component: "CMP-083-PDAC-V03-ENGINE"
    interface: "ArchitectureGateIntegrators"
    methods:
      - "verifyTestingCoverage"
      - "verifyTraceability"
      - "verifyVerificationEvidenceWithTargets"
      - "verifyVerificationEvidenceFile"
      - "buildTestingViolations"
      - "buildTraceabilityViolations"
  - component: "CMP-083-PDAC-V03-ENGINE"
    interface: "ArchitectureDirectiveSynchronizer"
    methods:
      - "SPECIALIZED_AGENT_TEMPLATES"
      - "renderAntigravityAgentFile"
      - "syncAgents"
citations:
  - id: UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
    digest: sha256:fa3a9e26dd85b1234802d5a09e3501f35e338ae206b96f08b64c970bcfc8d484
    comment: Primary use case.
  - id: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
    digest: sha256:fb76665beb93fa95165ebfb6e8df6d8fd1886450942fcf46cf18ee6b079fac75
    comment: Functional requirements for schemas, dynamic coverage, boundaries, and directive sync.
  - id: SB-098-NOMINAL-ARCHITECTURE-VERIFICATION-COVERAGE
    digest: sha256:51104b08a449370c886f0401ad44c9ab9d035c5a378c636094946b5c757387bc
    comment: Nominal architecture verification contract.
  - id: SB-098-FAIL-ARCHITECTURE-VERIFICATION-GAPS
    digest: sha256:8d0f3d997a623e2b9a26dc1b80a012449e43f964f8a7fac6937b663bd25252d2
    comment: Fail-closed gap detection contract.
  - id: SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY
    digest: sha256:c7aabb6b9419008bad6dd630ae5e3fc260549596c3a815aa685d2bfb53d996bc
    comment: Security confinement, ReDoS-safe globs, and single-parser YAML integrity.
  - id: PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION
    digest: sha256:4b6c7acdd7b6a74c1a60191ee05e9e144966d44d551f3722af4b622278016cc5
    comment: Data minimization and workspace-relative POSIX path normalization.
  - id: CMP-083-PDAC-V03-ENGINE
    digest: sha256:4d6c8fa8c6ece834260e9e632417dd05802b72551c21224af1050e3d0e7ca84c
    comment: Existing Level 2 verifier/schema component extended per YAGNI.
---

# Technical Design: CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE

## 1. Architectural Mapping & YAGNI Reuse
Maps strictly to existing Level 2 component `CMP-083-PDAC-V03-ENGINE` (`specs/architecture/CMP-083-PDAC-V03-ENGINE.md`, child of `CMP-CORE`, enclave `SEC-ENC-DMZ`), reusing `packages/core/src/code-graph/` (`CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS`) as a driven dependency without creating speculative new `CMP-*` components. Satisfies `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE`, `FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001`, `SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY`, and `PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION`.

| Layer / Module | Target Files | Responsibility |
| :--- | :--- | :--- |
| Closed JSON Schemas (13 arc42) | `schemas/architecture/*.schema.json` (3 updated minimal + 10 new full) | Backward-compatible optional `verification[]` across all 13 sections, optional `architecture-boundaries` with safe-relative-glob regex patterns on `component.schema.json`, `additionalProperties: false`, Draft 2020-12 `if/then` non-empty `rationale` on `kind: non-executable`, safe-relative-path regex forbidding `\` on `verified-by-tests`, and cardinality/length caps (`<= 64` items, `<= 256` chars). |
| Schema & Template Registries | `packages/core/src/verifiers/schemas.ts`, `packages/core/src/pdac/yaml-frontmatter.ts`, `packages/core/src/init/starter-schemas.ts` (regenerated via `npx tsx scripts/generate-starters.ts`), `packages/core/src/init/architecture-templates.ts`, `templates/architecture/*.template.md` | Register all 13 arc42 types plus `level-1-whitebox` and `glossary` aliases (omitting legacy `adr` alias) in `TYPE_TO_SCHEMA_MAP` and `PREFIX_TAXONOMY`; regenerate `STARTER_SCHEMAS_MAP`; scope fail-closed malformed/poisoned YAML frontmatter diagnostics strictly to architecture directories (`architecture/`, `docs/architecture/`, `specs/architecture/`) with all-ancestor symlink & post-`realpathSync` `.git/` checks; strip `js-yaml` `mark.snippet` on parse failures; synchronize starter templates. |
| Core Verification & Code-Graph Boundary Engine | `packages/core/src/verifiers/architecture-verification.ts`, `packages/core/src/code-graph/import-resolver.ts`, `packages/core/src/code-graph/adapters/typescript-graph-adapter.ts`, `packages/core/src/code-graph/adapters/polyglot-fallback-adapter.ts`, `packages/core/src/code-graph/sync-index.ts`, `packages/core/src/types/index.ts` | Confined `architecture/` + `docs/architecture/` + `specs/architecture/` discovery (all-ancestor `lstatSync` no-symlink + post-`realpathSync` `.git/` denylist + Windows case-insensitive drive normalization), single-parser YAML reuse (`parseSafeYamlFrontmatter`), non-recursive two-pointer/DP linear glob validator/matcher (`<= 4` total `**` segments, `<= 4` `*` per segment), parent-relative `resolveTsJsImport` fix, static `require`/`import()`/`import = require` extraction, fresh disk-only `buildCodeGraphDocumentSync` (skipping cache, failing closed on `MAX_INDEX_FILES` truncation), anti-spoofing `verified-by-tests` + auto-discovered architecture ID test scan, `collectOutgoingTargets` boundary fitness (with `allowed-dependencies !== undefined` active even on `[]`), and privacy-minimized POSIX diagnostics. |
| Gate & Reporting Integrators | `packages/core/src/verifiers/testing-coverage.ts`, `packages/core/src/verifiers/traceability.ts`, `packages/core/src/pdac/validators-citations-evidence.ts`, `packages/core/src/index.ts`, `packages/cli/src/commands/verify.ts`, `packages/mcp/src/tools/verification.ts` | Wire `verifyArchitectureCoverage` into `verifyTestingCoverage` and `verifyTraceability`; export `verifyVerificationEvidenceWithTargets` returning validated fresh-digest `outcome === 'passed'` file-level `artifact.id` and optional `anchor`/`test-id` sets; allow all 13 canonical arc42 types plus `'level-1-whitebox'` and `'glossary'` in `EVIDENCE_ALLOWED_TARGET_KINDS`; add symlink-confined `'docs/architecture'` alongside `'architecture'` and `'specs/architecture'` in `indexCrossLayerTargets`; surface bounded POSIX diagnostics in Markdown reports, CLI text/`--json`, and MCP responses. |
| 5-IDE Specialist Directives & Process | `packages/core/src/init/agent-templates.ts`, `.agent/agents/*.md`, `.claude/agents/*.md`, `.claude/skills/*/SKILL.md`, `.cursor/rules/*.mdc`, `.github/agents/*.agent.md` (synced via `pnpm run sync:agents`), `process/05_architecture_arc42_nafv4.md` | Align architect authoring, QA RED test translation, and Checkpoint 1/2 auditor/adversary directives across `minimal` and `full` arc42 profiles across all 5 IDE targets, verified by `packages/core/tests/agent-native-configs-drift.spec.ts`. |

### 1.1 Component Interaction & Runtime Sequence (Mermaid)

```mermaid
flowchart LR
    CLI["@aisdlc/cli verify.ts\n& @aisdlc/mcp verification.ts"] --> SCH["verifiers/schemas.ts\n(13 closed arc42 schemas)"]
    CLI --> TST["verifiers/testing-coverage.ts"]
    CLI --> TRC["verifiers/traceability.ts"]
    TST --> AVC["verifiers/architecture-verification.ts\n(confined discovery, linear DP glob,\nanti-spoofing linkage & boundary fitness)"]
    TRC --> AVC
    AVC --> YAML["pdac/yaml-frontmatter.ts\n(single hardened parser, no mark.snippet)"]
    AVC --> CG["code-graph/sync-index.ts +\nimport-resolver.ts + ts-adapter\n(fresh disk graph, collectOutgoingTargets)"]
    AVC --> EV["pdac/validators-citations-evidence.ts\n(verifyVerificationEvidenceWithTargets)"]
```

```mermaid
sequenceDiagram
    participant Caller as verify testing / verify traceability
    participant AVC as architecture-verification.ts
    participant YAML as parseSafeYamlFrontmatter
    participant CG as code-graph (sync-index + import-resolver)
    participant EV as verifyVerificationEvidenceWithTargets

    Caller->>AVC: verifyArchitectureCoverage(rootDir, { featureTagMap, customTestPatterns, enforceEvidence })
    AVC->>AVC: discoverArchitectureArtifacts(rootDir) [architecture/ + docs/architecture/ + specs/architecture/, all-ancestor lstat + realpath + .git denylist]
    AVC->>AVC: scanWorkspaceTestsForArchitectureIds(rootDir, discoveredIds, customTestPatterns)
    loop Each instantiated architecture file
        AVC->>YAML: parseSafeYamlFrontmatter(content, relPosixPath)
        alt Malformed / Poisoned YAML
            AVC-->>AVC: record INVALID_FRONTMATTER (safe reason + line only, no mark.snippet)
        else Valid Frontmatter
            AVC->>AVC: evaluateArchitectureVerificationEntries(...) [isPolyglotTestArtifact + token-boundary match + rationale + evidence]
            opt CMP-* with architecture-boundaries
                AVC->>AVC: validateBoundaryGlobPattern(...) [len<=256, items<=64, <=4 ** total, <=4 */seg, linear DP]
                AVC->>CG: buildCodeGraphDocumentSync(rootDir) [lazy fresh disk scan, fail closed if truncated]
                AVC->>CG: evaluateComponentBoundaries(...) [collectOutgoingTargets, 0-match fail-closed, allowed-dependencies !== undefined]
            end
        end
    end
    opt enforceEvidence && executable entries exist
        AVC->>EV: verifyVerificationEvidenceWithTargets(rootDir) [fresh-digest passed artifact.id + anchor/test-id]
    end
    AVC-->>Caller: ArchitectureVerificationResult (POSIX relative paths + bounded safe metadata only)
```

## 2. Contracts & Modular Helper Decomposition (Contract-Only)
Every new or modified function MUST adhere strictly to `quality-policy.yaml`: `CC <= 10`, `Cognitive <= 15`, `LOC <= 40`, and `MI >= 50`.

### 2.1 Closed JSON Schemas & Registry (`TSK-098-01`)
All 13 schemas under `schemas/architecture/` declare `"$schema": "https://json-schema.org/draft/2020-12/schema"` and `"additionalProperties": false`.

**Common frontmatter contract across all 10 new `full` arc42 schemas**:
- `required`: `["id", "type", "title", "status", "version", "arc42-section", "naf-perspective"]`.
- `properties` (common):
  - `id`: `string` matching the section's exact ID pattern below.
  - `type`: `const` or `enum` matching the section's `type` value(s) below.
  - `title`: `string` (`minLength: 3`).
  - `status`: `enum: ["draft", "proposed", "accepted", "approved", "deprecated", "superseded"]`.
  - `version`: SemVer `^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$`.
  - `schema-version`: optional `string`.
  - `owner`: optional `string`.
  - `arc42-section`: `integer` with `const` equal to the section number below.
  - `naf-perspective`: `string` (`minLength: 2`).
  - `supersedes` / `superseded-by`: optional `["string", "null"]` matching the same `id` pattern.
  - `citations`: optional PDaC cryptographic citations array (matching `component.schema.json`).
  - `verification`: optional `verification[]` array (`$defs.verificationEntry`, defined below).

**Exact catalog of all 13 schemas (including exact allowed domain properties & patterns verified against all 13 `templates/architecture/*.template.md` and `architecture/ARCH-CROSS-001.md`)**:

| # | Profile | Schema File | `type` Value(s) | ID Prefix Pattern | `arc42-section` | Section-Specific Allowed Properties & Patterns |
| :-: | :---: | :--- | :--- | :--- | :---: | :--- |
| 1 | `minimal` | `introduction-and-goals.schema.json` | `architecture-introduction` | `^ARCH-INTRO-[A-Z0-9]+(-[A-Z0-9]+)*$` | `1` (opt) | Existing properties (`cites-product-actors`, `cites-quality-goals`, `cites-journeys`) + optional `citations`, `verification`. |
| 2 | `full` | `architecture-constraints.schema.json` | `architecture-constraints` | `^ARCH-CONSTR-[A-Z0-9]+(-[A-Z0-9]+)*$` | `2` | `constraints`: opt array of `^(CON\|ACON)-[A-Z0-9]+(-[A-Z0-9]+)*$`; `license-policy`: opt `string` (`minLength: 1`). |
| 3 | `full` | `context-and-scope.schema.json` | `context-and-scope` | `^ARCH-CTX-[A-Z0-9]+(-[A-Z0-9]+)*$` | `3` | `operational-exchanges`: opt array of `^OIE-[A-Z0-9]+(-[A-Z0-9]+)*$`; `context-boundaries`: opt array of `^CTX-[A-Z0-9]+(-[A-Z0-9]+)*$`. |
| 4 | `full` | `solution-strategy.schema.json` | `solution-strategy` | `^ARCH-STRAT-[A-Z0-9]+(-[A-Z0-9]+)*$` | `4` | `strategies`: opt array of `^STRAT-[A-Z0-9]+(-[A-Z0-9]+)*$`. |
| 5 | `full` | `level-1-whitebox.schema.json` | `building-blocks-level-1` \| `level-1-whitebox` | `^ARCH-L1-[A-Z0-9]+(-[A-Z0-9]+)*$` | `5` | `bounded-contexts`: opt array of free-text `string` (`minLength: 1`, accepting names like `"Core Domain Context"` or `BC-*`); `contains-components`: opt array of `^CMP-[A-Z0-9]+(-[A-Z0-9]+)*$`. |
| 6 | `minimal` | `component.schema.json` | `component` | `^CMP-[A-Z0-9]+(-[A-Z0-9]+)*$` | `5` (opt) | Existing properties (`status` adds `"draft"`) + opt `arc42-section: 5`, `verification`, `architecture-boundaries`. |
| 7 | `full` | `runtime-view.schema.json` | `runtime-view` | `^ARCH-RUN-[A-Z0-9]+(-[A-Z0-9]+)*$` | `6` | `sequences`: opt array of `^SEQ-[A-Z0-9]+(-[A-Z0-9]+)*$`; `flows`: opt array of `^FLW-[A-Z0-9]+(-[A-Z0-9]+)*$`; `satisfies-requirements`: opt array of `^(FR\|QR\|CON\|SEC-REQ\|SAF-REQ\|PRIV-REQ)-[A-Z0-9]+(-[A-Z0-9]+)*$`. |
| 8 | `full` | `deployment-view.schema.json` | `deployment-view` | `^ARCH-DEP-[A-Z0-9]+(-[A-Z0-9]+)*$` | `7` | `deployment-nodes`: opt array of `^(RES\|DEP)-[A-Z0-9]+(-[A-Z0-9]+)*$`; `enclaves-mapped`: opt array of `^SEC-ENC-[A-Z0-9]+(-[A-Z0-9]+)*$`. |
| 9 | `full` | `cross-cutting-concepts.schema.json` | `cross-cutting-concepts` | `^ARCH-CROSS-[A-Z0-9]+(-[A-Z0-9]+)*$` | `8` | `data-models`: opt array of `^DATA-[A-Z0-9]+(-[A-Z0-9]+)*$`; `security-enclaves`: opt array of `^SEC-ENC-[A-Z0-9]+(-[A-Z0-9]+)*$` (accepts `SEC-ENC-DMZ` and `SEC-ENC-DMZ-001`); `security-policies`: opt array of `^SEC-POL-[A-Z0-9]+(-[A-Z0-9]+)*$`. |
| 10 | `minimal` | `adr.schema.json` | `architecture-decision-record` | `^ADR-[0-9]{3,4}(-[A-Z0-9]+)*$` | `9` (opt) | Existing properties (`status` adds `"draft"`) + opt `arc42-section: 9`, `citations`, `verification`. |
| 11 | `full` | `quality-requirements.schema.json` | `quality-requirements` | `^ARCH-QUAL-[A-Z0-9]+(-[A-Z0-9]+)*$` | `10` | `cites-quality-requirements`: opt array of `^(QR\|SEC-REQ\|PRIV-REQ)-[A-Z0-9]+(-[A-Z0-9]+)*$`. |
| 12 | `full` | `risks-and-technical-debt.schema.json` | `risks-and-technical-debt` | `^ARCH-RISK-[A-Z0-9]+(-[A-Z0-9]+)*$` | `11` | `risks`: opt array of `^RSK-[A-Z0-9]+(-[A-Z0-9]+)*$`. |
| 13 | `full` | `glossary.schema.json` | `architecture-glossary` \| `glossary` | `^ARCH-GLOSS-[A-Z0-9]+(-[A-Z0-9]+)*$` | `12` | `cites-domain-terms`: opt array of `^TERM-[A-Z0-9]+(-[A-Z0-9]+)*$`; `cites-bounded-contexts`: opt array of `^BC-[A-Z0-9]+(-[A-Z0-9]+)*$`. |

- **Optional `verification[]` Schema Contract (shared self-contained `$defs` across all 13 schemas)**:
  - `items`: closed object (`additionalProperties: false`), `required: ["id", "kind", "rule"]`.
  - `id`: `^[A-Z][A-Z0-9]+(-[A-Z0-9]+)+$`.
  - `kind`: enum `["fitness-function", "contract-test", "e2e", "bdd", "infra-test", "performance", "non-executable"]`.
  - `rule`: non-blank string (`minLength: 3`, `pattern: "\\S"`).
  - `verified-by-tests`: optional array (`minItems: 1`, `maxItems: 64`, `uniqueItems: true`) of safe workspace-relative POSIX path strings (`minLength: 1`, `maxLength: 256`, pattern forbidding `..` segments, leading `/` or `\`, any `\`, Windows drive/UNC prefixes, `.git` segment, and ASCII control chars `[\u0000-\u001f\u007f]`).
  - `rationale`: optional string (`minLength: 1`, `pattern: "[^\\s\\u0000-\\u001f\\u007f]"`), **required** via Draft 2020-12 `if/then` whenever `kind === "non-executable"`.
- **Optional `architecture-boundaries` Schema Contract (`schemas/architecture/component.schema.json` only)**:
  - Closed object (`additionalProperties: false`), `required: ["source-paths"]`.
  - `source-paths`: array (`minItems: 1`, `maxItems: 64`, `uniqueItems: true`) of safe-relative-glob strings (`minLength: 1`, `maxLength: 256`, pattern forbidding `..` segments, leading `/` or `\`, any `\`, Windows drive/UNC prefixes, `.git` segment, `{` or `}`, and ASCII control chars `[\u0000-\u001f\u007f]`).
  - `allowed-dependencies` / `forbidden-dependencies`: optional arrays (`maxItems: 64`, `uniqueItems: true`) of strings with the same safe-relative-glob schema pattern (`allowed-dependencies: []` is schema-valid and denotes zero permitted cross-component workspace imports).
- **Registry, Starter Generation & Self-Dogfooding Guards (`packages/core/src/verifiers/schemas.ts`, `packages/core/src/pdac/yaml-frontmatter.ts`)**:
  - Register all 13 canonical arc42 types plus `'level-1-whitebox'` and `'glossary'` aliases in `TYPE_TO_SCHEMA_MAP` and their prefixes (`ARCH-CONSTR-`, `ARCH-CTX-`, `ARCH-STRAT-`, `ARCH-L1-`, `ARCH-RUN-`, `ARCH-DEP-`, `ARCH-CROSS-`, `ARCH-QUAL-`, `ARCH-RISK-`, `ARCH-GLOSS-`) in `PREFIX_TAXONOMY`. **Explicitly do NOT add legacy `adr` alias** to `TYPE_TO_SCHEMA_MAP` so legacy `ADR-081` remains intact.
  - Regenerate `packages/core/src/init/starter-schemas.ts` strictly by executing `npx tsx scripts/generate-starters.ts` (never hand-edit generated starter schema maps) and update the expected `STARTER_SCHEMAS` count assertion in `packages/core/tests/init-full-scaffolding.spec.ts` (`45 -> 55`).
  - **Architecture-Scoped Fail-Closed YAML Validation**: In `evaluateArtifactFile` (`schemas.ts`), fail closed with an explicit `ArtifactSchemaViolation` on malformed/poisoned YAML frontmatter (`parseSafeYamlFrontmatter` returns `ok === false`) **strictly for files under canonical architecture directories (`architecture/`, `docs/architecture/`, `specs/architecture/`)** so historical legacy files under `specs/changes/` do not break `pnpm run verify:schemas`.
  - **No `js-yaml` `mark.snippet` Leakage**: In `parseSafeYamlObject` (`packages/core/src/pdac/yaml-frontmatter.ts`), extract only safe bounded `err.reason` (stripped of control chars and capped in length) and optional `err.mark?.line + 1` on `YAMLException` — NEVER include `js-yaml` `err.message` / `mark.snippet` raw YAML source excerpts.
  - **Confinement in `schemas.ts`**: Enforce all-ancestor `fs.lstatSync` no-symlink check + post-`realpathSync` `.git/` denylist + Windows case-insensitive drive-letter normalization before reading architecture files.
  - **Mandatory Self-Dogfooding Template & Repo Test**: Add automated tests in `packages/core/tests/architecture-templates.spec.ts` / `packages/core/tests/architecture-verification.spec.ts` proving all 13 `templates/architecture/*.template.md` frontmatters AND `architecture/ARCH-CROSS-001.md` pass `validateArtifactSchema` cleanly.

### 2.2 Core Engine Types & Contracts (`TSK-098-02`)
Added to `packages/core/src/types/index.ts`:
- `ArchitectureVerificationKind = 'fitness-function' | 'contract-test' | 'e2e' | 'bdd' | 'infra-test' | 'performance' | 'non-executable'`
- `ArchitectureVerificationEntry`: `{ id: string; kind: ArchitectureVerificationKind; rule: string; 'verified-by-tests'?: string[]; rationale?: string }`
- `ComponentArchitectureBoundaries`: `{ 'source-paths': string[]; 'allowed-dependencies'?: string[]; 'forbidden-dependencies'?: string[] }`
- `ArchitectureViolationCode`:
  - `'INVALID_FRONTMATTER'` | `'INVALID_VERIFICATION_CONTRACT'` | `'MISSING_NON_EXECUTABLE_RATIONALE'` | `'UNSAFE_PATH_REFERENCE'` | `'MISSING_TEST_LINKAGE'` | `'MISSING_VERIFICATION_EVIDENCE'` | `'UNSAFE_BOUNDARY_GLOB'` | `'ZERO_MATCH_SOURCE_PATHS'` | `'CODE_GRAPH_INDEX_TRUNCATED'` | `'FORBIDDEN_DEPENDENCY_IMPORT'` | `'DISALLOWED_DEPENDENCY_IMPORT'`
- `ArchitectureVerificationViolation`:
  - `{ code: ArchitectureViolationCode; artifactId: string; artifactType: string; file: string; ruleKind: 'frontmatter' | 'verification' | 'architecture-boundaries'; checkId?: string; jsonPointer?: string; sourceFile?: string; targetImport?: string; message: string }`
- `ArchitectureArtifactAuditItem`:
  - `{ id: string; type: string; file: string; executableChecks: number; verifiedExecutableChecks: number; nonExecutableChecks: number; boundaryRulesChecked: number; matchedSourceFiles: number; status: 'COMPLIANT' | 'FAILED'; violations: ArchitectureVerificationViolation[] }`
- `ArchitectureVerificationResult`:
  - `{ success: boolean; evaluatedArtifacts: number; compliantArtifacts: number; failedArtifacts: number; artifacts: ArchitectureArtifactAuditItem[]; violations: ArchitectureVerificationViolation[] }`

Core modules (`packages/core/src/verifiers/architecture-verification.ts`, `packages/core/src/code-graph/import-resolver.ts`, `packages/core/src/code-graph/adapters/typescript-graph-adapter.ts`, `packages/core/src/code-graph/sync-index.ts`):
- **Shared Confined Path Helper (`assertAllAncestorConfinedFile`)**:
  - Rejects empty strings, null bytes, backslashes (`\`), leading `/`, Windows drive/UNC prefixes, `..` segments, and `.git` segments before touching the filesystem.
  - Walks every ancestor segment from `repoRoot` down to the target calling `fs.lstatSync` and rejecting ANY symbolic link/junction along the entire path.
  - Calls `fs.realpathSync` on both `repoRoot` and target, normalizes Windows drive letters case-insensitively (`c:\` vs `C:\`), confirms confinement inside `realRoot`, and re-checks post-`realpathSync` relative segments against `.git/`.
  - On any rejection, returns a fixed bounded violation reason code — NEVER interpolates raw untrusted path/glob inputs or `assertConfinedPath` `err.message`.
- `discoverArchitectureArtifacts(rootDir: string)`:
  - Scans ONLY `<rootDir>/architecture/`, `<rootDir>/docs/architecture/`, and `<rootDir>/specs/architecture/` (skipping `templates/` and `*.template.md`), canonically sorted.
  - Applies `assertAllAncestorConfinedFile` to every traversed directory and Markdown file; any symlink escape is recorded as a fail-closed `UNSAFE_PATH_REFERENCE` violation using only the workspace-relative POSIX path (never following or revealing the external target).
- `validateBoundaryGlobPattern(rawPattern: string)` & `matchSafeGlob(normalizedPattern: string, relPosixPath: string)`:
  - `validateBoundaryGlobPattern` enforces: non-empty, `length <= 256`, no `\0` or ASCII control chars, no `\`, no leading `/`, no Windows drive/UNC prefix, no `..` segment, no `.git` segment, no `{` / `}` brace expansion, no extglob (`?(`, `*(`, `+(`, `@(`, `!(`), no adjacent `**/**`, **total `**` segments per pattern `<= 4`**, and at most `4` `*` wildcards per path segment.
  - `matchSafeGlob` implements a **non-recursive iterative two-pointer / dynamic-programming linear matcher** at BOTH the path-segment level (handling `**` across segments in `O(S_p * S_t)`) and the character level (handling `*` and `?` within a single segment in `O(C_p * C_t)`) with zero dynamic `RegExp` construction.
- `resolveTsJsImport` (`packages/core/src/code-graph/import-resolver.ts`) & `extractTsImports` (`packages/core/src/code-graph/adapters/typescript-graph-adapter.ts`):
  - **Parent-Relative Import Fix (`resolveTsJsImport`)**: Validate only non-empty, no `\0`, no leading `/`, and no Windows drive prefix upfront; check `tsConfigPaths` aliases; when specifier starts with `.`, join `path.posix.join(fromDir === '.' ? '' : fromDir, normSpecifier)` FIRST and THEN validate the joined workspace path via `sanitizeRelativeCandidate` + `matchTsCandidate`. This resolves legitimate cross-directory imports (`../other/module`) inside `repoRoot` while still rejecting repo-escaping traversals (`../../../../outside`).
  - **Dynamic & CommonJS Import Extraction (`extractTsImports`)**: In addition to static `ImportDeclaration`, extract static string literal specifiers from `CallExpression` matching `require('...')` and dynamic `import('...')`, plus `ImportEqualsDeclaration` (`import x = require('...')`).
- `buildCodeGraphDocumentSync(repoRoot: string): { doc: CodeGraphDocument; truncated: boolean }` (`packages/core/src/code-graph/sync-index.ts`):
  - **Fresh Disk-Backed Indexing (No Cache Spoofing)**: For security-critical boundary verification, skips `.aisdlc/cache/code-graph.json` completely and indexes confined workspace source files directly from disk via `collectSourceFiles` (enforcing all-ancestor `lstatSync` no-symlink check, `.git/` denylist, `MAX_FILE_BYTES`, and `CODE_GRAPH_LIMITS.MAX_INDEX_FILES`), reusing `extractTsImports`/`extractTsReexports`/`extractTsSymbols` and a shared synchronous `extractPolyglotFileSync` helper from `PolyglotFallbackAdapter`.
  - **Fail-Closed Truncation Guard**: Detects if additional indexable source files exist beyond `CODE_GRAPH_LIMITS.MAX_INDEX_FILES` (`truncated: true`) so `evaluateComponentBoundaries` emits an explicit fail-closed `CODE_GRAPH_INDEX_TRUNCATED` violation instead of silently evaluating an incomplete graph.
- `scanWorkspaceTestsForArchitectureIds(rootDir, targetIds, customTestPatterns?)` & `evaluateArchitectureVerificationEntries(artifact, rootDir, context)`:
  - **Anti-Spoofing on Explicit `verified-by-tests`**: Every path in `entry['verified-by-tests']` MUST pass `assertAllAncestorConfinedFile`, match `compileTestPatterns(customTestPatterns, true).matches(relPath)` (`isPolyglotTestArtifact`), NOT reside under `architecture/`, `docs/architecture/`, `specs/architecture/`, or `specs/product/`, exist as a regular file, and contain `entry.id` or `artifact.id` matched on strict token boundaries `(?<![A-Za-z0-9_-])ID(?![A-Za-z0-9_-])`.
  - **Implicit Auto-Discovery Test Linkage**: When `verified-by-tests` is omitted, checks `featureTagMap` (`.feature` tags) AND `archCodeTestMap` populated by `scanWorkspaceTestsForArchitectureIds`, which scans confined workspace files matching `isPolyglotTestArtifact` (excluding `architecture/`, `docs/architecture/`, `specs/architecture/`, `specs/product/`) for every instantiated architecture `artifact.id` and executable `verification[].id` using strict token-boundary matching (removing any restriction to `FR|QR|CON|SEC-REQ|PRIV-REQ`).
  - **Non-Executable Rationale**: Rejects absent, whitespace-only, or control-character-only `rationale` (`MISSING_NON_EXECUTABLE_RATIONALE`) without echoing raw `rationale` text.
  - **Active Verification Evidence**: When `enforceVerificationEvidence` is active, requires either `passedTargetIds.has(artifact.id)` (canonical file-level architecture ID citation) or `passedCheckAnchors.get(artifact.id)?.has(entry.id)` from `verifyVerificationEvidenceWithTargets` (`MISSING_VERIFICATION_EVIDENCE`).
- `evaluateComponentBoundaries(artifact, boundaries, rootDir, graphContext)`:
  - Validates `source-paths`, `allowed-dependencies`, `forbidden-dependencies` array bounds (`<= 64`) and each glob via `validateBoundaryGlobPattern` (`UNSAFE_BOUNDARY_GLOB`, without echoing raw untrusted glob strings).
  - If `graphContext.truncated` is `true`, emits `CODE_GRAPH_INDEX_TRUNCATED` and fails closed.
  - Matches `source-paths` strictly against `Object.keys(doc.nodes)`. If `matchedSourceFiles.size === 0`, fails closed (`ZERO_MATCH_SOURCE_PATHS`).
  - For each matched source file `s`, resolves all outgoing workspace targets via `collectOutgoingTargets(doc, node, resolverContext)` (covering `imports`, `reexports`, and same-namespace C# targets) and collects raw specifiers from `[...node.imports, ...(node.reexports ?? [])]`.
  - `forbidden-dependencies`: evaluates BOTH resolved workspace targets (`target in doc.nodes`) AND raw/external specifiers; any match emits `FORBIDDEN_DEPENDENCY_IMPORT`.
  - `allowed-dependencies`: **active whenever `boundaries['allowed-dependencies'] !== undefined` — including `[]`** (empty array means ZERO cross-component workspace imports permitted; never fail-open). Evaluates cross-component workspace targets (`target in doc.nodes && !matchedSourceFiles.has(target)`); any target failing to match at least one `allowed-dependencies` glob emits `DISALLOWED_DEPENDENCY_IMPORT`.

### 2.3 Gate, Evidence & CLI/MCP Integration (`TSK-098-03`)
- **`packages/core/src/pdac/validators-citations-evidence.ts`**:
  - **Evidence Contract**: Entries in `reports/verification-evidence.json` cite the architecture document's canonical file-level `artifact.id` (with its RFC 0038 raw-LF SHA-256 file digest, optionally carrying `anchor` or `test-id` identifying a specific `verification[].id` so `AISDLC006` digest validation passes deterministically without schema changes to `schemas/product/verification-evidence.schema.json`).
  - Export `verifyVerificationEvidenceWithTargets(rootDir: string, evidenceRelPath?: string): { diagnostics: PdacDiagnostic[]; passedTargetIds: ReadonlySet<string>; passedCheckAnchors: ReadonlyMap<string, ReadonlySet<string>> }` (with existing `verifyVerificationEvidenceFile` delegating to it). `passedTargetIds` and `passedCheckAnchors` are populated STRICTLY from schema-valid, Git-HEAD-valid, fresh-digest, `outcome === 'passed'` entries.
  - Extend `EVIDENCE_ALLOWED_TARGET_KINDS` with all 13 canonical arc42 types **plus** `'level-1-whitebox'` and `'glossary'` (`'architecture-introduction'`, `'architecture-constraints'`, `'context-and-scope'`, `'solution-strategy'`, `'building-blocks-level-1'`, `'level-1-whitebox'`, `'component'`, `'runtime-view'`, `'deployment-view'`, `'cross-cutting-concepts'`, `'architecture-decision-record'`, `'quality-requirements'`, `'risks-and-technical-debt'`, `'architecture-glossary'`, `'glossary'`).
  - Extend `indexCrossLayerTargets` to include `'docs/architecture'` alongside existing `'architecture'` and `'specs/architecture'`, enforcing all-ancestor `lstatSync` no-symlink confinement so symlink escapes are never indexed.
- **`packages/core/src/verifiers/testing-coverage.ts`**:
  - Invokes `verifyArchitectureCoverage(rootDir, ...)` inside `verifyTestingCoverage`, passing `customTestPatterns` (from `quality-policy.yaml`), scanned `.feature` tags, and validated evidence target sets from `verifyVerificationEvidenceWithTargets` when `options.enforceVerificationEvidence` is active.
  - Extends `TestingCoverageResult` with optional `architectureVerification?: ArchitectureVerificationResult` and folds `!architectureVerification.success` into `result.success`.
  - Appends a compact `## 3. Architecture Verification Coverage` Markdown table (workspace-relative POSIX paths and bounded IDs/statuses only) to `reportMarkdown` whenever architecture artifacts are evaluated.
- **`packages/core/src/verifiers/traceability.ts`**:
  - Invokes `verifyArchitectureCoverage(rootDir, ...)` inside `verifyTraceability`, passing `featureTagMap` and policy test patterns so implicit code-test linkage uses `scanWorkspaceTestsForArchitectureIds` across all instantiated architecture/check IDs.
  - Extends `TraceabilityResult` with optional `architectureVerification?: ArchitectureVerificationResult` and folds architecture violation count into `totalIssues` / `result.success`.
  - Appends an architecture verification summary section to `generateTraceabilityReportMarkdown` when architecture artifacts are evaluated, using strictly workspace-relative POSIX paths.
- **`packages/cli/src/commands/verify.ts` & `packages/mcp/src/tools/verification.ts`**:
  - `buildTestingViolations` and `buildTraceabilityViolations` map `result.architectureVerification?.violations` into structured JSON violation items (`type: 'ARCHITECTURE_VERIFICATION'`, `code`, `artifactId`, `file`, `checkId`, `sourceFile`, `targetImport`, `message`), and console printers display concise capped failure summaries.
  - MCP `verify_schemas`, `verify_testing`, and `verify_traceability` inherit all enriched structured results automatically through `executeSecuredTool` DLP sanitization.

### 2.4 5-IDE Specialist Agent Directives & Process Documentation (`TSK-098-04`)
- Update `packages/core/src/init/agent-templates.ts` (`SPECIALIZED_AGENT_TEMPLATES`, `renderAntigravityAgentFile`), run `pnpm run sync:agents` to synchronize all 5 IDE targets (`.agent/agents/*.md`, `.claude/agents/*.md`, `.claude/skills/*/SKILL.md`, `.cursor/rules/*.mdc`, `.github/agents/*.agent.md`), verify zero drift via `packages/core/tests/agent-native-configs-drift.spec.ts`, and update `process/05_architecture_arc42_nafv4.md`:
  - `agent-system-architect`: Declare `verification[]` checks on instantiated `minimal` and `full` arc42 artifacts and `architecture-boundaries` on `CMP-*` components where enforceable; justify any `kind: non-executable` entry with a concise, auditable `rationale`.
  - `agent-qa-engineer`: Translate every executable `verification[]` entry into failing RED tests (`.feature` tags or automated unit/contract/fitness/E2E tests referencing the check/artifact ID on token boundaries).
  - `agent-auditor` & `agent-adversary`: Audit `verification[]` completeness, reject unjustified `non-executable` escapes, and verify `CMP-*` `architecture-boundaries` in Checkpoints 1 and 2.

## 3. Security, Privacy & Backward-Compatibility Invariants
- **Confinement & Symlink Defense (`SEC-REQ-098-01`, `CWE-22`, `CWE-59`)**: Every discovered architecture file (`architecture/`, `docs/architecture/`, `specs/architecture/`), `verified-by-tests` path, and code-graph source file undergoes all-ancestor `fs.lstatSync` no-symlink checks, post-`realpathSync` `.git/` denylist validation, and Windows case-insensitive drive-letter normalization.
- **ReDoS & Resource Bounds (`SEC-REQ-098-01`, `CWE-1333`, `CWE-400`)**: Glob arrays capped at `<= 64`, pattern length `<= 256`, `<= 4` total `**` segments per pattern, `<= 4` `*` per segment, zero brace/extglob/backtracking regex compilation (non-recursive two-pointer/DP matcher); boundary scans build fresh from confined disk files and fail closed on `MAX_INDEX_FILES` truncation.
- **Single-Parser YAML & Anti-Spoofing (`SEC-REQ-098-01`, `CWE-776`, `CWE-1321`, `CWE-693`)**: `parseSafeYamlFrontmatter` is the sole YAML parser across `verify schemas`, `verify testing`, and `verify traceability`; malformed/poisoned YAML in architecture directories fails closed in all three gates; `non-executable` requires printable non-whitespace `rationale`; `verified-by-tests` requires existing confined polyglot test/`.feature` files outside architecture/product spec directories referencing the check/artifact ID on token boundaries; zero-matched `source-paths` and `allowed-dependencies: []` with cross-component imports fail closed; parent-relative imports, reexports, `require()`, and dynamic `import()` are all resolved.
- **Data Minimization (`PRIV-REQ-098-01`, GDPR Art. 5(1)(c)/25)**: `js-yaml` `mark.snippet` is stripped on parse errors; raw untrusted path/glob inputs and `assertConfinedPath` `err.message` are never interpolated into diagnostics; every diagnostic, Markdown report, CLI JSON item, MCP response, and evidence entry emits strictly `repoRoot`-relative POSIX paths and bounded safe structural metadata — zero absolute host paths, OS usernames, resolved symlink targets, source code excerpts, secrets, Git emails, or raw `rationale` prose. `schemas/product/verification-evidence.schema.json` remains closed (`additionalProperties: false`).
- **100% Backward Compatibility**: Existing `minimal` and legacy repositories without `verification[]` or `architecture-boundaries` — plus historical `specs/changes/` and `ADR-081` — continue passing `verify schemas`, `verify testing`, and `verify traceability` with zero breaking changes and zero code-graph indexing overhead when no `architecture-boundaries` are declared.

## 4. License Policy Compliance (`license-policy.yaml`)
- Zero new external dependencies introduced.

## 5. Revision History

| Version | Date | Author | Description | Reference |
| :--- | :--- | :--- | :--- | :--- |
| **1.1.0** | 2026-12-30 | agent-system-architect | Checkpoint 1 Round-1 remediation: include canonical `architecture/`, harden `resolveTsJsImport`/fresh disk `code-graph`/`reexports`/`allowed-dependencies: []`/`<= 4 **`, enumerate all 10 full arc42 schema properties & self-dogfooding test, scope `schemas.ts` fail-closed YAML, anti-spoofing `verified-by-tests` + auto-discovery ID scan, `verifyVerificationEvidenceWithTargets` + 15 target kinds, strip `mark.snippet`, and 5-IDE `sync:agents` parity | CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE |
| **1.0.0** | 2026-12-30 | agent-system-architect | Contract-first technical design for CHG-098 minimal and full arc42 architecture verification coverage and code-graph boundary fitness | CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE |

---
id: DESIGN-CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE
type: spec-design
change-id: CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE
title: "Technical Design: Breaking v7 Architecture Verification Coverage and Dedicated Gate 15 for Minimal and Full arc42"
version: "2.1.0"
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
      - "evidenceTargetId"
      - "evidenceCitationRecord"
  - component: "CMP-083-PDAC-V03-ENGINE"
    interface: "ArchitectureVerificationEngine"
    methods:
      - "discoverArchitectureArtifacts"
      - "validateBoundaryGlobPattern"
      - "matchSafeGlob"
      - "resolveTsJsImport"
      - "extractTsImports"
      - "buildCodeGraphDocumentSync"
      - "collectOutgoingTargets"
      - "scanWorkspaceTestsForArchitectureIds"
      - "evaluateArchitectureVerificationEntries"
      - "evaluateComponentBoundaries"
      - "verifyArchitectureCoverage"
  - component: "CMP-083-PDAC-V03-ENGINE"
    interface: "DedicatedGate15AndEvidenceAdapter"
    methods:
      - "verifyVerificationEvidenceWithTargets"
      - "verifyVerificationEvidenceFile"
      - "runVerifyArchitecture"
      - "buildArchitectureViolations"
      - "emitArchitectureJson"
      - "printArchitectureConsole"
      - "auditArchitectureGate"
      - "resolveStrictConfinedRoot"
      - "registerVerifyArchitectureTool"
  - component: "CMP-083-PDAC-V03-ENGINE"
    interface: "ArchitectureDirectiveSynchronizer"
    methods:
      - "SPECIALIZED_AGENT_TEMPLATES"
      - "renderAntigravityAgentFile"
      - "initProject"
citations:
  - id: UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
    digest: sha256:bf1ea824a353e54fa7df86b34ca8808ce38166c23c3e594bdfe1ac09c7d02520
    comment: Primary use case.
  - id: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
    digest: sha256:d0e2082df98a1dd8008f9c6ccc277ab45b86f91fca9bb00ffb723e41d848f083
    comment: Functional requirements for breaking v7 schemas, Gate 15, boundaries, self-dogfooding, and directive sync.
  - id: SB-098-NOMINAL-ARCHITECTURE-VERIFICATION-COVERAGE
    digest: sha256:6108e749fee87c78c576444bd64108ab2e45f1a752d366a3a98457e4d0ff0c5b
    comment: Nominal architecture verification contract.
  - id: SB-098-FAIL-ARCHITECTURE-VERIFICATION-GAPS
    digest: sha256:dc4c699507613f0a337b81d326c596919019d8c6c3e3ae9644cda667f7860e42
    comment: Fail-closed gap detection contract.
  - id: SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY
    digest: sha256:3dfe6c7d274812c412e7e742cafd19f1998b39e2e4e643818d50236af976ea44
    comment: Security confinement, ReDoS-safe globs, B6-R2 anti-masking, and single-parser YAML integrity.
  - id: PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION
    digest: sha256:31a82e0c07ad9d6edce249eb9aaa1ff7ee5afb53e5d9bb5668a4512225956bd0
    comment: Data minimization, MCP verify_architecture payload minimization, and workspace-relative POSIX path normalization.
  - id: CMP-083-PDAC-V03-ENGINE
    digest: sha256:cf078664628b595b16ee6c8eeb8a2a2ba71e8b3c3ff32c967b1db4f135e4d056
    comment: Existing Level 2 verifier/schema component extended per YAGNI.
  - id: ADR-098-ARCHITECTURE-VERIFICATION-GATE-AND-STRICT-ARC42-SCHEMAS
    digest: sha256:05a95968a934b4077b1512ce761d42cfe389607b07dbe163b2b447a464759618
    comment: Immutable breaking v7 ADR defining Gate 15, mandatory closed schemas, B6-R2 evidence contract, and manual v6-to-v7 migration guide.
---

# Technical Design: CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE

## 1. Architectural Mapping & YAGNI Reuse (`profile: major`, SemVer `6.4.0 -> 7.0.0`)
Maps strictly to existing Level 2 component `CMP-083-PDAC-V03-ENGINE` (`specs/architecture/CMP-083-PDAC-V03-ENGINE.md`, child of `CMP-CORE`, enclave `SEC-ENC-DMZ`) with CLI/MCP driving adapters in `packages/cli` (`CMP-CLI`) and `packages/mcp` (`CMP-MCP-SERVER`), consuming `packages/core/src/code-graph/` (`CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS`) without creating speculative new `CMP-*` components. Governed by immutable `ADR-098-ARCHITECTURE-VERIFICATION-GATE-AND-STRICT-ARC42-SCHEMAS`.

| Layer / Module | Target Files | Responsibility |
| :--- | :--- | :--- |
| Breaking v7 Closed JSON Schemas (13 arc42 + `B6-R2` Evidence) | `schemas/architecture/*.schema.json` (3 updated minimal + 10 new full), `schemas/product/common.schema.json`, `schemas/product/verification-evidence.schema.json` | **Breaking v7 (`SemVer 7.0.0`, zero legacy exemptions)**: `verification[]` (`minItems: 1`) REQUIRED on all 13 closed arc42 schemas; `architecture-boundaries` REQUIRED on executable `CMP-*` (`implementation-type` in `service \| dll \| function`, optional on `composite`) and `implementation-type: "composite"` requires `level: 1` via Draft 2020-12 `allOf`/`if/then`; canonical `type: architecture-decision-record` on `adr.schema.json` (zero legacy `type: adr` exemption); `B6-R2` closed `#/$defs/evidenceTargetId` and `#/$defs/evidenceCitationRecord` (`additionalProperties: false`, `required: ["id", "digest"]`, optional `anchor`) in `common.schema.json` referenced by `verification-evidence.schema.json` (leaving `#/$defs/productArtifactId` untouched). |
| Schema & Template Registries | `packages/core/src/verifiers/schemas.ts`, `packages/core/src/pdac/yaml-frontmatter.ts`, `packages/core/src/init/starter-schemas.ts` (regenerated via `npx tsx scripts/generate-starters.ts`), `packages/core/src/init/architecture-templates.ts`, `templates/architecture/*.template.md` | Register all 13 arc42 types plus `level-1-whitebox` and `glossary` aliases (omitting legacy `adr` alias) in `TYPE_TO_SCHEMA_MAP` and `PREFIX_TAXONOMY`; regenerate `STARTER_SCHEMAS_MAP`; fail closed in `verifyArtifactsSchemas` on ANY `.md` inside `architecture/`, `docs/architecture/`, or `specs/architecture/` (excluding templates) with missing/malformed YAML frontmatter, missing `id`, or unmapped/legacy `type` (including `type: adr` or arbitrary custom types), with all-ancestor symlink & post-`realpathSync` `.git/` checks; sanitize `buildEvaluationFailure` for architecture files so raw `String(err)` never leaks absolute host paths; strip `js-yaml` `mark.snippet`; synchronize starter templates with v7 `verification[]` and executable `CMP-*` `architecture-boundaries`. |
| Core Verification & Fresh-Disk Code-Graph Boundary Engine | `packages/core/src/verifiers/architecture-verification.ts`, `packages/core/src/code-graph/import-resolver.ts`, `packages/core/src/code-graph/adapters/typescript-graph-adapter.ts`, `packages/core/src/code-graph/adapters/polyglot-fallback-adapter.ts`, `packages/core/src/code-graph/sync-index.ts`, `packages/core/src/types/index.ts` | Confined `architecture/` + `docs/architecture/` + `specs/architecture/` discovery (all-ancestor `lstatSync` no-symlink + post-`realpathSync` `.git/` denylist + Windows case-insensitive drive normalization), single-parser `parseSafeYamlFrontmatter` reuse, standalone Gate 15 fail-closed enforcement on missing/malformed frontmatter, missing `id`, unmapped/legacy `type`, missing/empty `verification[]`, or executable `CMP-*` omitting `architecture-boundaries`, non-recursive two-pointer/DP linear glob validator/matcher (`<= 256` chars, `<= 64` items, `<= 2` `**` segments per pattern, `<= 4` `*`/segment), parent-relative `../` `resolveTsJsImport` fix, static `require()`/dynamic `import()`/`import = require()`/`NoSubstitutionTemplateLiteral` extraction, fresh disk-only `buildCodeGraphDocumentSync` (skipping cache, failing closed on `MAX_INDEX_FILES` truncation), `collectOutgoingTargets` (including `reexports`), anti-spoofing `verified-by-tests` + `scanWorkspaceTestsForArchitectureIds`, `allowed-dependencies !== undefined` active even on `[]`, and `PRIV-REQ-098-01` bounded POSIX diagnostics. |
| Dedicated Gate 15 & `B6-R2` Evidence Integration | `packages/core/src/pdac/validators-citations-evidence.ts`, `packages/core/src/index.ts`, `packages/core/src/init/index.ts`, `packages/cli/src/commands/verify.ts`, `packages/cli/src/commands/check.ts`, `packages/cli/src/index.ts`, `package.json`, `packages/mcp/src/tools/verification.ts`, `packages/mcp/src/tools/security.ts`, `packages/mcp/src/tools/composite-gates.ts` | Expose dedicated **Gate 15** (`aisdlc verify architecture`, `pnpm run verify:architecture`, `STANDARD_AISDLC_SCRIPTS['verify:architecture']`, wired into ALL THREE full-gate runners: CLI `aisdlc verify all`, MCP `verify({ profile: "full" })` `runExtendedGates`, and CLI pre-flight `aisdlc check` `collectPreflightGates`; `scripts/verify-checkpoint-1.ts` remains Gate 8-only pre-code) and MCP `verify_architecture` with strict `baseRoot` / explicit non-empty `allowedRoots` confinement (never default-open external roots) & fixed sanitized rejection error in both response and audit logs; cleanly decoupled from Gate 2 and Gate 4; export `verifyVerificationEvidenceWithTargets` (15 target kinds, all-ancestor symlink-confined across all 3 arch dirs, empty sets on invalid `revision` or `outcome !== 'passed'`, unanchored-only `passedTargetIds` + anchored-only `passedCheckAnchors`). |
| Self-Dogfooding v7 Migration & Test Fixtures | `architecture/*.md` (16, incl. `CMP-OBSERVABILITY.md` -> `level: 1, implementation-type: composite` + `non-executable` rationale), `specs/architecture/*.md` (24 + `ADR-098`, migrating `ADR-081` & moving `ADR-098` citations into YAML frontmatter), `examples/sentinel-core/architecture/*.md` (5, incl. 3 frontmatter-less files + `CMP-TELEMETRY-INGEST` boundaries) & `examples/sentinel-core/reports/verification-evidence.json`, `tests/steps/`, `packages/{core,cli,mcp}/tests/*.spec.ts` | Dogfood v7 required `verification[]` and executable `CMP-*` `architecture-boundaries` across this repository and `examples/sentinel-core`, align all impacted scaffolding/schema/CLI/MCP test suites, and prove `pnpm run test:bdd`, `pnpm run verify:architecture`, `pnpm run verify:all`, and `pnpm run verify:example` pass 100%. |
| 5-IDE Specialist Directives & Full Docs/Site Sync | `packages/core/src/init/agent-templates.ts`, 5 IDE targets via `pnpm run sync:agents`, `site/{index.html,dashboard.html,llms.txt,llms-full.txt}`, `docs/{index.md,roadmap.md}`, `zensical.toml`, `README.md`, `packages/{cli,core,mcp}/README.md`, `manuals/man-{user,prod}-aisdlc.md`, `process/{README,05_architecture_arc42_nafv4,09_agent_protocols,10_quality_management_and_release_gates}.md`, `packages/core/tests/chg-091-manuals-and-site.spec.ts`, `tests/steps/chg-091-helpers.ts` | Synchronize 5-IDE agent directives (`agent-system-architect`, `agent-qa-engineer`, `agent-auditor`, `agent-adversary`) and update all public, site dashboard (`pnpm run site:generate`), operational, manual (`UC-098-ARCHITECTURE-VERIFICATION-COVERAGE` in `man-user-aisdlc.md`), process, and `7.0.0` version-alignment tests/docs for AI-SDLC v7.0.0 and Gate 15. |

### 1.1 Component Interaction & Dedicated Gate 15 Sequence (Mermaid)

```mermaid
flowchart LR
    CLI["@aisdlc/cli\naisdlc verify schemas (Gate 8)\naisdlc verify architecture (Gate 15)\naisdlc verify all (Gates 1-15)"] --> SCH["verifiers/schemas.ts\n(13 strict v7 arc42 schemas)"]
    MCP["@aisdlc/mcp\nverify_schemas\nverify_architecture (executeSecuredTool)"] --> SCH
    CLI --> AVC["verifiers/architecture-verification.ts\n(Gate 15: confined discovery, linear DP glob,\nanti-spoofing linkage & boundary fitness)"]
    MCP --> AVC
    AVC --> YAML["pdac/yaml-frontmatter.ts\n(single hardened parser, no mark.snippet)"]
    AVC --> CG["code-graph/sync-index.ts +\nimport-resolver.ts + ts-adapter\n(fresh disk graph, collectOutgoingTargets)"]
    AVC --> EV["pdac/validators-citations-evidence.ts\n(verifyVerificationEvidenceWithTargets\nunanchored-only passedTargetIds)"]
```

```mermaid
sequenceDiagram
    participant Caller as Gate 15 (CLI verify architecture / verify all / MCP verify_architecture)
    participant AVC as architecture-verification.ts
    participant YAML as parseSafeYamlFrontmatter
    participant CG as code-graph (sync-index + import-resolver)
    participant EV as verifyVerificationEvidenceWithTargets

    Caller->>AVC: verifyArchitectureCoverage(rootDir, { featureTagMap, customTestPatterns, enforceEvidence: true })
    AVC->>AVC: discoverArchitectureArtifacts(rootDir) [architecture/ + docs/architecture/ + specs/architecture/, all-ancestor lstat + realpath + .git denylist]
    AVC->>AVC: scanWorkspaceTestsForArchitectureIds(rootDir, discoveredIds, customTestPatterns)
    opt Executable entries exist
        AVC->>EV: verifyVerificationEvidenceWithTargets(rootDir) [B6-R2: unanchored -> passedTargetIds; anchored -> passedCheckAnchors ONLY]
    end
    loop Each instantiated architecture file
        AVC->>YAML: parseSafeYamlFrontmatter(content, relPosixPath)
        alt Malformed / Poisoned YAML
            AVC-->>AVC: record INVALID_FRONTMATTER (safe reason + line only, no mark.snippet)
        else Valid Frontmatter
            AVC->>AVC: evaluateArchitectureVerificationEntries(...) [isPolyglotTestArtifact + token-boundary match + rationale + B6-R2 evidence check]
            opt CMP-* executable (or composite with architecture-boundaries)
                AVC->>AVC: validateBoundaryGlobPattern(...) [len<=256, items<=64, <=2 ** per pattern, <=4 */seg, linear DP]
                AVC->>CG: buildCodeGraphDocumentSync(rootDir) [lazy fresh disk scan, fail closed if truncated]
                AVC->>CG: evaluateComponentBoundaries(...) [collectOutgoingTargets, 0-match fail-closed, allowed-dependencies !== undefined]
            end
        end
    end
    AVC-->>Caller: ArchitectureVerificationResult (POSIX relative paths + bounded safe metadata only)
```

## 2. Contracts & Modular Helper Decomposition (Contract-Only)
Every new or modified function MUST adhere strictly to `quality-policy.yaml`: `CC <= 10`, `Cognitive <= 15`, `LOC <= 40`, and `MI >= 50`.

### 2.1 Breaking v7 Closed JSON Schemas, `B6-R2` Evidence Schema & Registry (`TSK-098-01`)
All 13 schemas under `schemas/architecture/` declare `"$schema": "https://json-schema.org/draft/2020-12/schema"` and `"additionalProperties": false`, with **zero backward-compatibility or legacy exemptions**:

**Common frontmatter contract across all 10 new `full` arc42 schemas**:
- `required`: `["id", "type", "title", "status", "version", "arc42-section", "naf-perspective", "verification"]`.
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
  - `verification`: **REQUIRED** non-empty `verification[]` array (`minItems: 1`, `$defs.verificationEntry`).

**Exact catalog of all 13 schemas (all 3 `minimal` schemas ALSO add `"verification"` to `required`)**:

| # | Profile | Schema File | `type` Value(s) | ID Prefix Pattern | `arc42-section` | Section-Specific Properties & Breaking v7 Requirements |
| :-: | :---: | :--- | :--- | :--- | :---: | :--- |
| 1 | `minimal` | `introduction-and-goals.schema.json` | `architecture-introduction` | `^ARCH-INTRO-[A-Z0-9]+(-[A-Z0-9]+)*$` | `1` (opt) | Existing properties (`cites-product-actors`, `cites-quality-goals`, `cites-journeys`) + opt `citations` + **REQUIRED `verification` (`minItems: 1`)**. |
| 2 | `full` | `architecture-constraints.schema.json` | `architecture-constraints` | `^ARCH-CONSTR-[A-Z0-9]+(-[A-Z0-9]+)*$` | `2` | `constraints`: opt array of `^(CON\|ACON)-[A-Z0-9]+(-[A-Z0-9]+)*$`; `license-policy`: opt `string` (`minLength: 1`); **REQUIRED `verification` (`minItems: 1`)**. |
| 3 | `full` | `context-and-scope.schema.json` | `context-and-scope` | `^ARCH-CTX-[A-Z0-9]+(-[A-Z0-9]+)*$` | `3` | `operational-exchanges`: opt array of `^OIE-[A-Z0-9]+(-[A-Z0-9]+)*$`; `context-boundaries`: opt array of `^CTX-[A-Z0-9]+(-[A-Z0-9]+)*$`; **REQUIRED `verification` (`minItems: 1`)**. |
| 4 | `full` | `solution-strategy.schema.json` | `solution-strategy` | `^ARCH-STRAT-[A-Z0-9]+(-[A-Z0-9]+)*$` | `4` | `strategies`: opt array of `^STRAT-[A-Z0-9]+(-[A-Z0-9]+)*$`; **REQUIRED `verification` (`minItems: 1`)**. |
| 5 | `full` | `level-1-whitebox.schema.json` | `building-blocks-level-1` \| `level-1-whitebox` | `^ARCH-L1-[A-Z0-9]+(-[A-Z0-9]+)*$` | `5` | `bounded-contexts`: opt array of free-text `string` (`minLength: 1`); `contains-components`: opt array of `^CMP-[A-Z0-9]+(-[A-Z0-9]+)*$`; **REQUIRED `verification` (`minItems: 1`)**. |
| 6 | `minimal` | `component.schema.json` | `component` | `^CMP-[A-Z0-9]+(-[A-Z0-9]+)*$` | `5` (opt) | Existing properties (`status` adds `"draft"`) + opt `arc42-section: 5` + **REQUIRED `verification` (`minItems: 1`)** + **REQUIRED `architecture-boundaries` via `allOf`/`if/then` when `implementation-type` in `["service", "dll", "function"]`** + **REQUIRED `level: 1` when `implementation-type === "composite"`** (`architecture-boundaries` optional on `composite` Level-1 logical containers). |
| 7 | `full` | `runtime-view.schema.json` | `runtime-view` | `^ARCH-RUN-[A-Z0-9]+(-[A-Z0-9]+)*$` | `6` | `sequences`: opt array of `^SEQ-[A-Z0-9]+(-[A-Z0-9]+)*$`; `flows`: opt array of `^FLW-[A-Z0-9]+(-[A-Z0-9]+)*$`; `satisfies-requirements`: opt array of `^(FR\|QR\|CON\|SEC-REQ\|SAF-REQ\|PRIV-REQ)-[A-Z0-9]+(-[A-Z0-9]+)*$`; **REQUIRED `verification` (`minItems: 1`)**. |
| 8 | `full` | `deployment-view.schema.json` | `deployment-view` | `^ARCH-DEP-[A-Z0-9]+(-[A-Z0-9]+)*$` | `7` | `deployment-nodes`: opt array of `^(RES\|DEP)-[A-Z0-9]+(-[A-Z0-9]+)*$`; `enclaves-mapped`: opt array of `^SEC-ENC-[A-Z0-9]+(-[A-Z0-9]+)*$`; **REQUIRED `verification` (`minItems: 1`)**. |
| 9 | `full` | `cross-cutting-concepts.schema.json` | `cross-cutting-concepts` | `^ARCH-CROSS-[A-Z0-9]+(-[A-Z0-9]+)*$` | `8` | `data-models`: opt array of `^DATA-[A-Z0-9]+(-[A-Z0-9]+)*$`; `security-enclaves`: opt array of `^SEC-ENC-[A-Z0-9]+(-[A-Z0-9]+)*$`; `security-policies`: opt array of `^SEC-POL-[A-Z0-9]+(-[A-Z0-9]+)*$`; **REQUIRED `verification` (`minItems: 1`)**. |
| 10 | `minimal` | `adr.schema.json` | `architecture-decision-record` | `^ADR-[0-9]{3,4}(-[A-Z0-9]+)*$` | `9` (opt) | Existing properties (`status` adds `"draft"`) + opt `arc42-section: 9`, `citations` + **REQUIRED `verification` (`minItems: 1`)**. Legacy `type: adr` strictly disallowed. |
| 11 | `full` | `quality-requirements.schema.json` | `quality-requirements` | `^ARCH-QUAL-[A-Z0-9]+(-[A-Z0-9]+)*$` | `10` | `cites-quality-requirements`: opt array of `^(QR\|SEC-REQ\|PRIV-REQ)-[A-Z0-9]+(-[A-Z0-9]+)*$`; **REQUIRED `verification` (`minItems: 1`)**. |
| 12 | `full` | `risks-and-technical-debt.schema.json` | `risks-and-technical-debt` | `^ARCH-RISK-[A-Z0-9]+(-[A-Z0-9]+)*$` | `11` | `risks`: opt array of `^RSK-[A-Z0-9]+(-[A-Z0-9]+)*$`; **REQUIRED `verification` (`minItems: 1`)**. |
| 13 | `full` | `glossary.schema.json` | `architecture-glossary` \| `glossary` | `^ARCH-GLOSS-[A-Z0-9]+(-[A-Z0-9]+)*$` | `12` | `cites-domain-terms`: opt array of `^TERM-[A-Z0-9]+(-[A-Z0-9]+)*$`; `cites-bounded-contexts`: opt array of `^BC-[A-Z0-9]+(-[A-Z0-9]+)*$`; **REQUIRED `verification` (`minItems: 1`)**. |

- **Required `verification[]` Schema Contract (shared self-contained `$defs` across all 13 schemas)**:
  - `type: "array"`, `minItems: 1`, `maxItems: 64`.
  - `items`: closed object (`additionalProperties: false`), `required: ["id", "kind", "rule"]`.
  - `id`: `^[A-Z][A-Z0-9]+(-[A-Z0-9]+)+$`.
  - `kind`: enum `["fitness-function", "contract-test", "e2e", "bdd", "infra-test", "performance", "non-executable"]`.
  - `rule`: non-blank string (`minLength: 3`, `pattern: "\\S"`).
  - `verified-by-tests`: optional array (`minItems: 1`, `maxItems: 64`, `uniqueItems: true`) of safe workspace-relative POSIX path strings (`minLength: 1`, `maxLength: 256`, pattern forbidding `..` segments, leading `/` or `\`, any `\`, Windows drive/UNC prefixes, `.git` segment, and ASCII control chars `[\u0000-\u001f\u007f]`).
  - `rationale`: optional string (`minLength: 1`, `pattern: "[^\\s\\u0000-\\u001f\\u007f]"`), **required** via Draft 2020-12 `if/then` whenever `kind === "non-executable"`.
- **Conditionally Required `architecture-boundaries` & `composite` Level-1 Schema Contract (`schemas/architecture/component.schema.json`)**:
  - Top-level Draft 2020-12 `allOf` combining two `if/then` invariants:
    1. `if: { properties: { "implementation-type": { enum: ["service", "dll", "function"] } }, required: ["implementation-type"] }, then: { required: ["architecture-boundaries"] }`.
    2. `if: { properties: { "implementation-type": { const: "composite" } }, required: ["implementation-type"] }, then: { properties: { level: { const: 1 } }, required: ["level"] }` (matching `ADR-098` §3.1 so Level 2/3 components cannot disguise themselves as `composite` to evade `architecture-boundaries`).
  - Optional on `implementation-type: "composite"` (`level: 1`), but validated against the closed object schema whenever present.
  - Closed object (`additionalProperties: false`), `required: ["source-paths"]`.
  - `source-paths`: array (`minItems: 1`, `maxItems: 64`, `uniqueItems: true`) of safe-relative-glob strings (`minLength: 1`, `maxLength: 256`, pattern forbidding `..` segments, leading `/` or `\`, any `\`, Windows drive/UNC prefixes, `.git` segment, `{` or `}`, and ASCII control chars `[\u0000-\u001f\u007f]`).
  - `allowed-dependencies` / `forbidden-dependencies`: optional arrays (`maxItems: 64`, `uniqueItems: true`) with the same safe-relative-glob pattern (`allowed-dependencies: []` denotes zero permitted cross-component workspace imports).
- **`B6-R2` Closed Evidence Schema Contract (`schemas/product/common.schema.json` + `schemas/product/verification-evidence.schema.json`)**:
  - In `schemas/product/common.schema.json` (leaving `#/$defs/productArtifactId` and `#/$defs/citationRecord` **completely untouched**):
    - Add `#/$defs/evidenceTargetId`: `{ "type": "string", "pattern": "^(ACT|JRN|UC|BR|TERM|BC|FR|QR|CON|SB|LC|SEC-REQ|PRIV-REQ|ARCH-INTRO|ARCH-CONSTR|ARCH-CTX|ARCH-STRAT|ARCH-L1|CMP|ARCH-RUN|ARCH-DEP|ARCH-CROSS|ADR|ARCH-QUAL|ARCH-RISK|ARCH-GLOSS)-[A-Z0-9]+(-[A-Z0-9]+)*$" }`.
    - Add `#/$defs/evidenceCitationRecord`: `{ "type": "object", "additionalProperties": false, "required": ["id", "digest"], "properties": { "id": { "$ref": "#/$defs/evidenceTargetId" }, "digest": { "$ref": "#/$defs/digest" }, "anchor": { "$ref": "#/$defs/citationAnchor" } } }`.
  - In `schemas/product/verification-evidence.schema.json`: point `properties.results.items.properties.citations.items.$ref` to `"urn:aisdlc:schema:product:common:v1alpha2#/$defs/evidenceCitationRecord"`.
- **Registry, Starter Generation & Hardening (`packages/core/src/verifiers/schemas.ts`, `packages/core/src/pdac/yaml-frontmatter.ts`)**:
  - Register all 13 canonical arc42 types plus `'level-1-whitebox'` and `'glossary'` aliases in `TYPE_TO_SCHEMA_MAP` and their prefixes in `PREFIX_TAXONOMY`. Strictly omit legacy `'adr'` alias.
  - Regenerate `packages/core/src/init/starter-schemas.ts` via `npx tsx scripts/generate-starters.ts` (never hand-edit).
  - Synchronize `templates/architecture/*.template.md` and `packages/core/src/init/architecture-templates.ts` so every starter template includes valid v7 `verification[]` (and executable `component.template.md` includes `architecture-boundaries`).
  - **Gate 8 Fail-Closed Architecture Policy & Error Sanitization (`packages/core/src/verifiers/schemas.ts`, `packages/core/src/pdac/yaml-frontmatter.ts`)**:
    - For **ANY** `.md` file inside `architecture/`, `docs/architecture/`, or `specs/architecture/` (excluding `templates/` and `*.template.md`), `verifyArtifactsSchemas` (`evaluateArtifactFile`) MUST **fail closed** (never silently skip by returning `null`) when: (1) YAML frontmatter is missing, malformed, or poisoned, (2) `id` is missing/blank, or (3) `type` is unmapped or legacy (including legacy `type: adr` or arbitrary custom types).
    - Enforce all-ancestor `fs.lstatSync` no-symlink, post-`realpathSync` `.git/` denylist, and Windows case-insensitive drive normalization on architecture files.
    - Sanitize `buildEvaluationFailure` (and all architecture error paths in `schemas.ts`) so raw `String(err)` / `err.message` NEVER leaks absolute host paths, OS usernames, or raw `js-yaml` `mark.snippet` (`PRIV-REQ-098-01`); strip `js-yaml` `mark.snippet` in `packages/core/src/pdac/yaml-frontmatter.ts`.

### 2.2 Core Engine Types & Contracts (`TSK-098-02`)
Added to `packages/core/src/types/index.ts`:
- `ArchitectureVerificationKind = 'fitness-function' | 'contract-test' | 'e2e' | 'bdd' | 'infra-test' | 'performance' | 'non-executable'`
- `ArchitectureVerificationEntry`: `{ id: string; kind: ArchitectureVerificationKind; rule: string; 'verified-by-tests'?: string[]; rationale?: string }`
- `ComponentArchitectureBoundaries`: `{ 'source-paths': string[]; 'allowed-dependencies'?: string[]; 'forbidden-dependencies'?: string[] }`
- `ArchitectureViolationCode`: `'INVALID_FRONTMATTER' | 'INVALID_VERIFICATION_CONTRACT' | 'MISSING_NON_EXECUTABLE_RATIONALE' | 'UNSAFE_PATH_REFERENCE' | 'MISSING_TEST_LINKAGE' | 'MISSING_VERIFICATION_EVIDENCE' | 'UNSAFE_BOUNDARY_GLOB' | 'ZERO_MATCH_SOURCE_PATHS' | 'CODE_GRAPH_INDEX_TRUNCATED' | 'FORBIDDEN_DEPENDENCY_IMPORT' | 'DISALLOWED_DEPENDENCY_IMPORT'`
- `ArchitectureVerificationViolation`: `{ code: ArchitectureViolationCode; artifactId: string; artifactType: string; file: string; ruleKind: 'frontmatter' | 'verification' | 'architecture-boundaries'; checkId?: string; jsonPointer?: string; sourceFile?: string; targetImport?: string; message: string }`
- `ArchitectureArtifactAuditItem`: `{ id: string; type: string; file: string; executableChecks: number; verifiedExecutableChecks: number; nonExecutableChecks: number; boundaryRulesChecked: number; matchedSourceFiles: number; status: 'COMPLIANT' | 'FAILED'; violations: ArchitectureVerificationViolation[] }`
- `ArchitectureVerificationResult`: `{ success: boolean; evaluatedArtifacts: number; compliantArtifacts: number; failedArtifacts: number; artifacts: ArchitectureArtifactAuditItem[]; violations: ArchitectureVerificationViolation[] }`

Core engine (`packages/core/src/verifiers/architecture-verification.ts`, `packages/core/src/code-graph/{import-resolver,sync-index}.ts`, `packages/core/src/code-graph/adapters/{typescript-graph-adapter,polyglot-fallback-adapter}.ts`):
- **Confined Path Helper (`assertAllAncestorConfinedFile`)**: rejects `\0`, `\`, leading `/`, Windows drive/UNC prefixes, `..`, `.git`; walks every ancestor with `fs.lstatSync` rejecting symlinks/junctions; validates `fs.realpathSync` containment with Windows case-insensitive drive normalization and post-`realpathSync` `.git/` denylist; returns bounded safe violation reasons without interpolating raw untrusted inputs or `assertConfinedPath` `err.message`.
- `discoverArchitectureArtifacts(rootDir)`: dynamically discovers instantiated `.md` files strictly under `architecture/`, `docs/architecture/`, and `specs/architecture/` (skipping `templates/` and `*.template.md`), canonically sorted, emitting fail-closed `UNSAFE_PATH_REFERENCE` on symlink escapes without disclosing external targets.
- **Standalone Gate 15 Fail-Closed Frontmatter & Schema Completeness Guard**: When Gate 15 runs standalone (`aisdlc verify architecture` or MCP `verify_architecture` without a prior Gate 8 run), `architecture-verification.ts` MUST fail closed with bounded safe violation codes (`INVALID_FRONTMATTER` / `INVALID_VERIFICATION_CONTRACT` / `UNSAFE_BOUNDARY_GLOB`) on ANY discovered architecture file exhibiting: (1) missing or malformed/poisoned YAML frontmatter, (2) missing/blank `id`, (3) unmapped or legacy `type` (including legacy `type: adr` or arbitrary custom types), (4) missing or empty `verification[]`, or (5) executable `CMP-*` (`implementation-type` in `service | dll | function`) omitting `architecture-boundaries` (or `implementation-type: "composite"` with `level !== 1`).
- `validateBoundaryGlobPattern` & `matchSafeGlob`: caps length `<= 256`, array `<= 64`, **`<= 2` `**` segments per pattern** (matching `SEC-REQ-098-01` §1.2 verbatim), and `<= 4` `*`/segment; rejects `\0`, control chars, `\`, leading `/`, drive/UNC, `..`, `.git`, `{...}`, extglob, adjacent `**/**`; runs non-recursive two-pointer/DP linear matching at segment and character levels with zero dynamic `RegExp`.
- `resolveTsJsImport` (`import-resolver.ts`): joins `path.posix.join(fromDir === '.' ? '' : fromDir, normSpecifier)` for relative imports (`./` and `../`) BEFORE `sanitizeRelativeCandidate` + `matchTsCandidate`, fixing legitimate parent-relative workspace imports while rejecting repo-escaping traversals.
- `extractTsImports` (`typescript-graph-adapter.ts`): extracts static `ImportDeclaration`, static `require('...')`, dynamic `import('...')`, `import x = require('...')`, and `NoSubstitutionTemplateLiteral` specifiers (`require(\`...\`)` / `import(\`...\`)`).
- `buildCodeGraphDocumentSync(repoRoot)` (`sync-index.ts`): fresh disk-only scan (bypassing `.aisdlc/cache/code-graph.json`), enforcing all-ancestor `lstatSync` no-symlink confinement, `.git/` & `node_modules` exclusion, `MAX_FILE_BYTES`, and returning `{ doc, truncated }` so hitting `CODE_GRAPH_LIMITS.MAX_INDEX_FILES` triggers fail-closed `CODE_GRAPH_INDEX_TRUNCATED`; reuses `extractPolyglotFileSync` from `PolyglotFallbackAdapter`.
- `scanWorkspaceTestsForArchitectureIds` & `evaluateArchitectureVerificationEntries`:
  - Explicit `verified-by-tests`: must pass `assertAllAncestorConfinedFile`, match `isPolyglotTestArtifact`, exclude `architecture/`/`docs/architecture/`/`specs/architecture/`/`specs/product/`, exist as regular file, and contain `entry.id` or `artifact.id` on token boundaries `(?<![A-Za-z0-9_-])ID(?![A-Za-z0-9_-])`.
  - Implicit discovery: checks `.feature` tags AND confined workspace tests scanned for discovered architecture/check IDs on token boundaries.
  - Non-executable: requires printable non-whitespace `rationale` (`MISSING_NON_EXECUTABLE_RATIONALE` without echoing raw `rationale`).
  - Active evidence (`B6-R2`): executable check `entry.id` on `artifact.id` is satisfied iff `passedTargetIds.has(artifact.id)` (unanchored file-level citation) OR `passedCheckAnchors.get(artifact.id)?.has(entry.id)` (exact matching anchor); otherwise emits `MISSING_VERIFICATION_EVIDENCE`.
- `evaluateComponentBoundaries`: validates bounds and globs, fails closed on `truncated` (`CODE_GRAPH_INDEX_TRUNCATED`) or `matchedSourceFiles.size === 0` (`ZERO_MATCH_SOURCE_PATHS`), resolves outgoing targets via `collectOutgoingTargets` (including `reexports` and C# same-namespace targets), evaluates `forbidden-dependencies` against workspace + external specifiers, and enforces `allowed-dependencies` whenever `!== undefined` (including `[]` = zero permitted cross-component imports).

### 2.3 Dedicated Gate 15 & `B6-R2` Anchored Evidence Precision (`TSK-098-03`)
- **`packages/core/src/pdac/validators-citations-evidence.ts`**:
  - Export `verifyVerificationEvidenceWithTargets(rootDir: string, evidenceRelPath?: string): { diagnostics: PdacDiagnostic[]; passedTargetIds: ReadonlySet<string>; passedCheckAnchors: ReadonlyMap<string, ReadonlySet<string>> }` (with `verifyVerificationEvidenceFile` delegating to it).
  - **`B6-R2` Exact Unanchored vs. Anchored Rule & Revision/Outcome Fail-Closed Guard**:
    - Whenever `revision` fails Git-HEAD validation (`!isEvidenceOnlyFollowupCommit(...)`) or schema validation fails, `verifyVerificationEvidenceWithTargets` MUST return **empty** `passedTargetIds` and **empty** `passedCheckAnchors` (never trusting citations from stale/mismatched revisions).
    - For every schema-valid, Git-HEAD-valid, fresh-digest result entry with `outcome === 'passed'` (entries with `outcome !== 'passed'` or stale/unresolvable citations NEVER populate either set):
      - When `!cit.anchor` (unanchored citation): insert `cit.id` into `passedTargetIds`.
      - When `typeof cit.anchor === 'string' && cit.anchor.length > 0` (anchored citation): insert `cit.anchor` **ONLY** into `passedCheckAnchors.get(cit.id)` and **NEVER** insert `cit.id` into `passedTargetIds`.
  - Register all 15 target kinds in `EVIDENCE_ALLOWED_TARGET_KINDS`: the 13 canonical arc42 types plus `'level-1-whitebox'` and `'glossary'`.
  - Enforce all-ancestor `fs.lstatSync` no-symlink + post-`realpathSync` confinement across **ALL THREE** architecture directories (`architecture/`, `docs/architecture/`, `specs/architecture/`) inside `indexCrossLayerTargets`.
- **Dedicated Gate 15 CLI, Composite Gate Parity & Starter Scripts (`packages/cli/src/commands/verify.ts`, `packages/cli/src/commands/check.ts`, `packages/cli/src/index.ts`, `packages/core/src/init/index.ts`, `package.json`, `packages/core/src/index.ts`)**:
  - Export `verifyArchitectureCoverage` from `@aisdlc/core` (`packages/core/src/index.ts`).
  - Add `runVerifyArchitecture`, `buildArchitectureViolations`, `emitArchitectureJson`, and `printArchitectureConsole` in `packages/cli/src/commands/verify.ts` (gate name `'architecture'`, `--root`, `--json`, `--format`, `--silent`).
  - Register `aisdlc verify architecture` subcommand in `packages/cli/src/index.ts`, `"verify:architecture": "tsx packages/cli/src/index.ts verify architecture"` in root `package.json`, and `'verify:architecture': 'aisdlc verify architecture'` in `STANDARD_AISDLC_SCRIPTS` (`packages/core/src/init/index.ts`).
  - **Full Composite Gate Parity (All Three Full-Gate Runners)**:
    1. CLI `aisdlc verify all` (`packages/cli/src/commands/verify.ts`): add `architecture: { success: runVerifyArchitecture({ root, silent: isSilent, json: false }) }` to `collectSyncNonAsyncGates` and `{ key: 'architecture', title: '  15. Architecture Verification & Boundaries:    ' }` to `VERIFY_ALL_GATES_LIST`.
    2. MCP `verify({ profile: "full" })` (`packages/mcp/src/tools/composite-gates.ts`): wire `verifyArchitectureCoverage({ rootDir: root })` into `runExtendedGates` as `{ name: 'architecture', success, summary }`.
    3. CLI pre-flight `aisdlc check` (`packages/cli/src/commands/check.ts`): add `auditArchitectureGate(rootDir)` and wire it into `collectPreflightGates`.
    - *(Note: `scripts/verify-checkpoint-1.ts` remains Gate 8-only pre-code because Checkpoint 1 runs prior to implementation and test execution.)*
  - **Clean Decoupling**: Do NOT invoke `verifyArchitectureCoverage` inside `verifyTraceability` (Gate 2) or `verifyTestingCoverage` (Gate 4), eliminating duplicate execution.
- **Dedicated Gate 15 MCP Strict Confinement & Zero Raw Path Disclosure (`packages/mcp/src/tools/verification.ts`, `packages/mcp/src/tools/security.ts`)**:
  - Add `registerVerifyArchitectureTool` exposing `verify_architecture` (`{ root: z.string().optional() }`), wired into `registerVerificationTools`.
  - Add a hardened strict-confinement helper (`resolveStrictConfinedRoot` in `packages/mcp/src/tools/security.ts`, invoked by `registerVerifyArchitectureTool` / strict option in `executeSecuredTool`) that enforces confinement strictly inside canonical `baseRoot` (or explicit non-empty `options.allowedRoots` — **NEVER** default-open external roots for `verify_architecture` even when `allowExternalRoots` is unset).
  - On confinement rejection (or internal error), emit a fixed sanitized rejection message (e.g., `"Security violation: requested workspace root is outside the confined workspace boundary."`) containing **ZERO** raw caller `root`, **ZERO** `normalizedRoot`/`abs_host_root`, and **ZERO** raw `assertConfinedPath`/`assertWithinRoot`/`resolveExternalRoot` `err.message` — enforced identically in BOTH the MCP tool response AND MCP audit logs (`recordToolAudit` / `reports/mcp-audit.jsonl`) per `PRIV-REQ-098-01`, alongside DLP filtering and zero `mark.snippet` / raw `rationale` echo.

### 2.4 Self-Dogfooding v7 Migration (`TSK-098-04`), 5-IDE Parity (`TSK-098-05`) & Full Docs (`TSK-098-06`)
- **`TSK-098-04`**:
  - **Root Repository Architecture (`architecture/` 16 files + `specs/architecture/` 24 files + `ADR-098`)**:
    - Migrate all `16` files in `architecture/` with truthful `verification[]` and executable `CMP-*` `architecture-boundaries`.
    - **`CMP-OBSERVABILITY.md` Truthful v7 Disposition**: Reclassify `architecture/components/CMP-OBSERVABILITY.md` from `level: 2, implementation-type: dll` to `level: 1, implementation-type: composite` (logical cross-cutting observability capability container until `chg-009-runtime-observability` is implemented and creates `@ai-sdlc/observability` source code) with `verification[]` using `kind: non-executable` + auditable `rationale` (never fake-wiring unrelated source globs).
    - Migrate all `24` files in `specs/architecture/` + `ADR-098`: migrate `specs/architecture/ADR-081-YAML-FRONTMATTER-CITATIONS.md` (`type: adr -> architecture-decision-record`, `date -> decision-date`, `related-components -> affects-components`, plus `verification[]`), and move `specs/architecture/ADR-098-ARCHITECTURE-VERIFICATION-GATE-AND-STRICT-ARC42-SCHEMAS.md`'s citations from HTML comment into YAML frontmatter alongside `verification[]`.
  - **`examples/sentinel-core/` Self-Dogfooding**:
    - Author full closed v7 YAML frontmatter + `verification[]` on the 3 currently frontmatter-less files (`examples/sentinel-core/architecture/01_introduction_goals.md`, `06_runtime_view.md`, `08_security_concept.md`), add `verification[]` + `architecture-boundaries` targeting `src/telemetry/**` on `examples/sentinel-core/architecture/components/CMP-TELEMETRY-INGEST.md`, and add `verification[]` to `examples/sentinel-core/architecture/09_decisions/ADR-*.md`.
    - Add canonical architecture citations to `examples/sentinel-core/reports/verification-evidence.json` and update `packages/cli/tests/standalone-project.spec.ts` evidence fixture.
  - **Root BDD & All Impacted Existing Test Suites**:
    - Add root BDD steps & `reports/verification-evidence.json` entries for `SB-098-*`, `LC-098-*`, `SEC-REQ-098-01`, `PRIV-REQ-098-01`, and canonical architecture targets.
    - Update ALL impacted existing test suites: `packages/core/tests/m3-init.spec.ts` (`45 -> 55`), `packages/core/tests/schemas-scribe.spec.ts`, `packages/core/tests/init-full-scaffolding.spec.ts`, `packages/core/tests/schemas-coverage.spec.ts`, `packages/cli/tests/standalone-project.spec.ts`, `packages/cli/tests/verify-json.spec.ts` (`runVerifyAll` + `aisdlc check` gate counts), `packages/cli/tests/verify-async-skills-paths.spec.ts`, `packages/cli/tests/verify-cli-orchestration.spec.ts`, `packages/cli/tests/verify-commands.spec.ts`, `packages/mcp/tests/mcp-server.spec.ts`, `packages/mcp/tests/m2-tools-gates.spec.ts`, and `packages/mcp/tests/m2-tools-registrars.spec.ts` (`15 -> 16`, `33 -> 34`).
    - Prove `pnpm run test:bdd`, `pnpm run verify:architecture`, `pnpm run verify:all`, and `pnpm run verify:example` pass 100%.
- **`TSK-098-05`**: Update `packages/core/src/init/agent-templates.ts` (`agent-system-architect`, `agent-qa-engineer`, `agent-auditor`, `agent-adversary`) and run `pnpm run sync:agents` across all 5 IDE targets (`.agent/`, `.claude/`, `.cursor/`, `.github/`), verified by `packages/core/tests/agent-native-configs-drift.spec.ts`.
- **`TSK-098-06`**: Update GitHub Page & SEO/LLM docs (`site/index.html`, `site/dashboard.html` via `pnpm run site:generate`, `site/llms.txt`, `site/llms-full.txt`), Zensical docs (`docs/index.md`, `docs/roadmap.md`, `zensical.toml` if needed), READMEs (`README.md`, `packages/{cli,core,mcp}/README.md`), Operational & User Manuals (`manuals/man-user-aisdlc.md` adding `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE` to `use-cases-covered`, `manuals/man-prod-aisdlc.md`), Process docs (`process/README.md` if applicable, `process/05_architecture_arc42_nafv4.md`, `process/09_agent_protocols.md`, `process/10_quality_management_and_release_gates.md`), and `7.0.0` (`profile: major`) version alignment in `packages/core/tests/chg-091-manuals-and-site.spec.ts` and `tests/steps/chg-091-helpers.ts`.

## 3. Security, Privacy & Breaking v7 Invariants
- **Breaking Major Contract (`SemVer 6.4.0 -> 7.0.0`, Zero Legacy Exemptions)**: Every instantiated `minimal` and `full` arc42 document requires `verification[]` (`minItems: 1`); legacy `type: adr` is rejected; every executable `CMP-*` (`service | dll | function`) requires `architecture-boundaries`; `composite` `CMP-*` requires `level: 1`; both Gate 8 (`schemas.ts`) and standalone Gate 15 (`architecture-verification.ts`) fail closed on missing/malformed frontmatter, missing `id`, or unmapped/legacy `type`. Manual v6 → v7 migration steps are documented in `ADR-098` (automated `aisdlc migrate` transformation is out of scope).
- **Confinement & Symlink Defense (`SEC-REQ-098-01`, `CWE-22`, `CWE-59`, `CWE-209`)**: All-ancestor `fs.lstatSync` no-symlink checks across `architecture/`, `docs/architecture/`, and `specs/architecture/` (including `indexCrossLayerTargets`), post-`realpathSync` `.git/` denylist, Windows case-insensitive drive normalization, and MCP `verify_architecture` strict `baseRoot` / explicit non-empty `allowedRoots` confinement (never default-open external roots) with fixed sanitized error messages in both response and audit logs.
- **ReDoS & Fresh-Disk Bounds (`SEC-REQ-098-01`, `CWE-1333`, `CWE-400`, `CWE-693`)**: Glob caps (`<= 256` chars, `<= 64` items, `<= 2` `**` segments per pattern matching `SEC-REQ-098-01` §1.2 verbatim, `<= 4` `*`/segment, linear DP matcher); fresh disk-only `code-graph` failing closed on `MAX_INDEX_FILES` truncation (`CODE_GRAPH_INDEX_TRUNCATED`).
- **`B6-R2` Evidence Anti-Masking & Linkage Anti-Spoofing (`SEC-REQ-098-01`, `CWE-693`)**: Closed `evidenceTargetId` / `evidenceCitationRecord`; empty `passedTargetIds`/`passedCheckAnchors` on invalid `revision` or `outcome !== 'passed'`; unanchored citations populate `passedTargetIds`, anchored citations populate ONLY `passedCheckAnchors`; `verified-by-tests` requires confined existing polyglot test/`.feature` files referencing check/artifact ID on token boundaries.
- **Data Minimization (`PRIV-REQ-098-01`, GDPR Art. 5(1)(c)/25)**: `js-yaml` `mark.snippet` stripped; `schemas.ts` `buildEvaluationFailure` sanitized for architecture files; zero host paths, OS usernames, raw caller `root`, `assertConfinedPath`/`assertWithinRoot` `err.message`, raw source snippets, secrets, Git emails, or raw `rationale` prose in Gate 8/15 CLI diagnostics, MCP `verify_architecture` payloads/audit logs, or `reports/verification-evidence.json`.

## 4. License Policy Compliance (`license-policy.yaml`)
- Zero new external dependencies introduced.

## 5. Revision History

| Version | Date | Author | Description | Reference |
| :--- | :--- | :--- | :--- | :--- |
| **2.1.0** | 2026-12-30 | agent-system-architect | Checkpoint 1 Round-2 remediation: align `**` globstar cap to `<= 2`, Gate 8 & standalone Gate 15 fail-closed on missing/malformed/legacy/unmapped architecture frontmatter + sanitized `schemas.ts` errors, strict MCP `verify_architecture` confinement without raw path disclosure in responses/audit logs, composite gate parity (`verify all`, MCP `composite-gates.ts`, CLI `aisdlc check`) + `STANDARD_AISDLC_SCRIPTS`, `composite` Level-1 schema invariant + `CMP-OBSERVABILITY` disposition, 3-dir symlink confinement & revision/outcome empty-set guard in `validators-citations-evidence.ts`, and complete self-dogfooding/test/site scope | CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE |
| **2.0.0** | 2026-12-30 | agent-system-architect | Align with Product Owner approved breaking v7.0.0 (`profile: major`) scope: mandatory `verification[]` on all 13 schemas, mandatory `architecture-boundaries` on executable `CMP-*`, zero legacy exemptions, dedicated Gate 15 (`aisdlc verify architecture` + MCP `verify_architecture` decoupled from Gates 2/4), `B6-R2` closed evidence contract & unanchored-only `passedTargetIds`, `ADR-098` with v6->v7 migration guide, self-dogfooding migration, and full docs/site update | CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE |
| **1.1.0** | 2026-12-30 | agent-system-architect | Checkpoint 1 Round-1 remediation | CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE |
| **1.0.0** | 2026-12-30 | agent-system-architect | Initial contract-first technical design | CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE |

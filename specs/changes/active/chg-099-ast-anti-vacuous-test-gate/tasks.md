---
id: TSK-PLAN-CHG-099-AST-ANTI-VACUOUS-TEST-GATE
type: task-plan
change-id: CHG-099-AST-ANTI-VACUOUS-TEST-GATE
title: 'Verifiable Tasks Breakdown: Dedicated Gate 16 Polyglot AST Anti-Vacuous Test Quality Verifier'
version: 1.0.0
schema-version: '1.0'
status: draft
pdac-scope: none
pdac-scope-reason: "Task breakdown delegates canonical PDaC citations to sibling proposal.md, spec.md, and design.md."
governance-summary:
  autonomous-tasks-count: 4
  human-review-plan-count: 0
  ambiguous-count: 0
  high-risk-manual-count: 0
tasks:
  - id: TSK-099-01
    title: Implement Polyglot Anti-Vacuous Test Engine (TS/JS ts-morph AST + 5-Language Linear Structural Scanner) with Confinement and Privacy-Minimized Diagnostics
    complexity: MEDIUM
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    implements-components:
      - CMP-083-PDAC-V03-ENGINE
    satisfies-requirements:
      - FR-099-AST-ANTI-VACUOUS-TEST-GATE-001
      - SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE
      - PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION
    implements-contracts:
      - PolyglotTestQualityEngine.discoverConfinedTestFiles
      - PolyglotTestQualityEngine.sanitizeTestName
      - PolyglotTestQualityEngine.analyzeTsJsTestSource
      - PolyglotTestQualityEngine.analyzePolyglotTestSource
      - PolyglotTestQualityEngine.stripCommentsAndStringsLinear
      - PolyglotTestQualityEngine.verifyTestQuality
    verification:
      method: automated-unit-test
      command-or-criteria: "pnpm run typecheck && pnpm test -- packages/core/tests/test-quality.spec.ts"
    assigned-to: agent-developer
    status: COMPLETED

  - id: TSK-099-02
    title: Expose Dedicated Gate 16 Across CLI (verify test-quality, verify all, check), Standard Scripts, and MCP (verify_test_quality, verify full profile)
    complexity: MEDIUM
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    blocked-by:
      - TSK-099-01
    implements-components:
      - CMP-083-PDAC-V03-ENGINE
    satisfies-requirements:
      - FR-099-AST-ANTI-VACUOUS-TEST-GATE-001
      - SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE
      - PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION
    implements-contracts:
      - DedicatedGate16Adapter.runVerifyTestQuality
      - DedicatedGate16Adapter.buildTestQualityViolations
      - DedicatedGate16Adapter.emitTestQualityJson
      - DedicatedGate16Adapter.printTestQualityConsole
      - DedicatedGate16Adapter.auditTestQualityGate
      - DedicatedGate16Adapter.registerVerifyTestQualityTool
    verification:
      method: automated-unit-test
      command-or-criteria: "pnpm run typecheck && pnpm test -- packages/cli/tests/verify-json.spec.ts packages/cli/tests/verify-async-skills-paths.spec.ts packages/cli/tests/check-helpers.spec.ts packages/cli/tests/verify-security-composite-helpers.spec.ts packages/mcp/tests/mcp-server.spec.ts packages/mcp/tests/m2-tools-gates.spec.ts packages/mcp/tests/m2-tools-registrars.spec.ts"
    assigned-to: agent-developer
    status: COMPLETED

  - id: TSK-099-03
    title: Self-Dogfood Gate 16 on AI-SDLC and examples/sentinel-core, Align Impacted Gate/Tool Test Suites, and Bind Root BDD Steps
    complexity: MEDIUM
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    blocked-by:
      - TSK-099-02
    implements-components:
      - CMP-083-PDAC-V03-ENGINE
    satisfies-requirements:
      - FR-099-AST-ANTI-VACUOUS-TEST-GATE-001
      - UC-099-AST-ANTI-VACUOUS-TEST-GATE
      - SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE
      - PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION
    implements-contracts:
      - PolyglotTestQualityEngine.verifyTestQuality
      - DedicatedGate16Adapter.runVerifyTestQuality
      - DedicatedGate16Adapter.registerVerifyTestQualityTool
    verification:
      method: quality-gate
      command-or-criteria: "pnpm run verify:test-quality && pnpm run test:bdd && pnpm test -- packages/cli/tests/verify-json.spec.ts packages/cli/tests/verify-async-skills-paths.spec.ts packages/cli/tests/check-helpers.spec.ts packages/cli/tests/verify-security-composite-helpers.spec.ts packages/mcp/tests/mcp-server.spec.ts packages/mcp/tests/m2-tools-gates.spec.ts packages/mcp/tests/m2-tools-registrars.spec.ts tests/steps/chg-099-root-bdd.spec.ts && pnpm run verify:example"
    assigned-to: agent-developer
    status: COMPLETED

  - id: TSK-099-04
    title: Synchronize 5-IDE Agent Directives, Deliver Holistic v7.1.0 GitHub Page/Docs/Manuals/Process Updates, and Bump SemVer to 7.1.0
    complexity: LOW
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    blocked-by:
      - TSK-099-03
    implements-components:
      - CMP-083-PDAC-V03-ENGINE
    satisfies-requirements:
      - FR-099-AST-ANTI-VACUOUS-TEST-GATE-001
      - UC-099-AST-ANTI-VACUOUS-TEST-GATE
    implements-contracts:
      - TestQualityDirectiveAndReleaseSynchronizer.SPECIALIZED_AGENT_TEMPLATES
      - TestQualityDirectiveAndReleaseSynchronizer.STANDARD_AISDLC_SCRIPTS
    verification:
      method: quality-gate
      command-or-criteria: "pnpm run sync:agents && pnpm test -- packages/core/tests/agent-native-configs-drift.spec.ts packages/core/tests/manual-schemas.spec.ts packages/core/tests/chg-091-manuals-and-site.spec.ts && pnpm run site:generate && pnpm run docs:stage && pnpm run check:fix && pnpm run typecheck && pnpm test && pnpm run verify:quality && pnpm run verify:test-quality && pnpm run verify:all"
    assigned-to: agent-developer
    status: COMPLETED
supersedes: null
superseded-by: null
---

# Verifiable Tasks Breakdown: CHG-099-AST-ANTI-VACUOUS-TEST-GATE (`profile: minor`, `7.0.0 -> 7.1.0`)

All tasks trace to `UC-099-AST-ANTI-VACUOUS-TEST-GATE`, `FR-099-AST-ANTI-VACUOUS-TEST-GATE-001`, `SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE`, `PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION`, and `CMP-083-PDAC-V03-ENGINE`. Every new or modified function MUST satisfy `quality-policy.yaml` (`CC <= 10`, `Cognitive <= 15`, `LOC <= 40`, `MI >= 50`) and export pure helpers with direct unit tests for clean-CI Gate 1 compliance.

| Task ID | Target Files & Scope | Autonomy | Acceptance Criteria & Verification |
| :--- | :--- | :---: | :--- |
| `TSK-099-01` | `packages/core/src/verifiers/test-quality.ts`, `packages/core/src/verifiers/test-quality-polyglot.ts`, `packages/core/src/types/index.ts`, `packages/core/src/index.ts`, `specs/architecture/CMP-083-PDAC-V03-ENGINE.md` — Confined test file discovery (`isPolyglotUnitTestFile` skipping `.feature` files up front, skipping `EXCLUDED_TEST_DIRS` before symlink inspection, failing closed with `UNSAFE_TEST_PATH` on any symlink inside non-excluded paths + all-ancestor `fs.lstatSync` + post-`realpathSync` `.git/` denylist + Windows drive normalization, `<= 2 MiB` byte cap, pure static analysis only — never `eval`/import); native `ts-morph` AST analyzer for `.ts`/`.tsx`/`.js`/`.jsx`/`.mjs`/`.cjs` (`it`, `test`, `it.each`, `test.each`, skipping `.skip`/`.todo`) detecting all 5 defect classes (`TAUTOLOGICAL_ASSERTION` incl. pure literal unary/binary folding `1 + 1`/`!false`, unreassigned local `const`/`let` primitive literal folding, negated/unary literal matchers `not.toBe(false)`/`toBeNull()`/`toBeUndefined()`/`toBeDefined()`, and self-comparisons; `ASSERTIONLESS_TEST` recognizing ONLY genuine assertion/test-fail/BDD-runner primitives and strictly file-local `assert*`/`expect*` helpers whose own AST body asserts or throws — never blanket `verify*`/`check*`; `SWALLOWED_EXCEPTION` flagging empty, comment-only, or no-op/swallow `catch`/`except` blocks `void`/`return`/`pass`/`...`/`console.*` without assertion/`fail()`/`throw`/asserted state flag while exempting `CatchClause` inside `finally {}`; `TRIVIAL_EMPTY_TEST`; `NO_SUT_COUPLING_TEST`); linear comment-/string-stripped structural scanner (`test-quality-polyglot.ts`) with bounded $O(n)$ single-pass local literal binding folding for Python (`def test_*`), Go (`func Test*`), Rust (`#[test] fn *`), C# (`[Fact]`/`[Theory]`/`[Test]`), and Java (`@Test`); privacy-minimized diagnostics (workspace-relative POSIX paths, bounded sanitized `testName <= 80 chars` with lightweight email/token redaction, `line`, `code`, fixed message — zero raw test source lines or secrets); update `specs/architecture/CMP-083-PDAC-V03-ENGINE.md` (`architecture-boundaries.source-paths` with `test-quality.ts` & `test-quality-polyglot.ts`, `verification[]` with `test-quality.spec.ts`) as soon as created | `AUTONOMOUS` | All 5 defect classes detected across all 6 language ecosystems with zero false positives on string/template-literal fixtures and `finally {}` cleanup; path/symlink escapes, `.git/`, and `> 2 MiB` files fail closed in linear time with zero code execution and zero raw source/secret echo; `CMP-083` boundaries synced for Gate 15; `"pnpm run typecheck && pnpm test -- packages/core/tests/test-quality.spec.ts"` passes |
| `TSK-099-02` | `packages/cli/src/commands/verify.ts` (`runVerifyTestQuality` + Gate 16 in `collectSyncNonAsyncGates` & `VERIFY_ALL_GATES_LIST`), `packages/cli/src/index.ts` (`verify test-quality`), `packages/cli/src/commands/check.ts` (`auditTestQualityGate`), root `package.json` (`verify:test-quality`), `packages/core/src/init/index.ts` (`STANDARD_AISDLC_SCRIPTS['verify:test-quality']`), `packages/mcp/src/tools/verification.ts` (`registerVerifyTestQualityTool` using `executeSecuredTool(..., { strictConfinement: true })` reusing `resolveStrictConfinedRoot`), `packages/mcp/src/tools/composite-gates.ts` (Gate 16 `test-quality` in `runExtendedGates`) | `AUTONOMOUS` | Dedicated Gate 16 runs standalone via CLI (`aisdlc verify test-quality`, `pnpm run verify:test-quality`) and MCP (`verify_test_quality` with strict confinement and zero raw path echo) and is orchestrated inside `aisdlc verify all`, `aisdlc check`, and MCP `verify({ profile: "full" })`; `"pnpm run typecheck && pnpm test -- packages/cli/tests/verify-json.spec.ts packages/cli/tests/verify-async-skills-paths.spec.ts packages/cli/tests/check-helpers.spec.ts packages/cli/tests/verify-security-composite-helpers.spec.ts packages/mcp/tests/mcp-server.spec.ts packages/mcp/tests/m2-tools-gates.spec.ts packages/mcp/tests/m2-tools-registrars.spec.ts"` passes |
| `TSK-099-03` | Remediate the 2 genuinely vacuous existing repo tests (`packages/core/tests/fixtures/tests/unit/sample.spec.ts` and `examples/sentinel-core/tests/benchmarks/latency_benchmark.spec.ts`), self-dogfood Gate 16 across AI-SDLC repository and `examples/sentinel-core`, update impacted gate/tool-count test suites (`packages/cli/tests/{verify-json,verify-async-skills-paths,check-helpers,verify-security-composite-helpers}.spec.ts`, `packages/mcp/tests/{mcp-server,m2-tools-gates,m2-tools-registrars}.spec.ts`), and bind root BDD steps (`tests/steps/chg-099-root-bdd.spec.ts`) | `AUTONOMOUS` | Both existing vacuous tests remediated; `pnpm run verify:test-quality` exits `0` (0 violations) on AI-SDLC and `examples/sentinel-core`; all impacted CLI/MCP gate-count & tool-count suites and root BDD steps pass; `"pnpm run verify:test-quality && pnpm run test:bdd && pnpm test -- packages/cli/tests/verify-json.spec.ts packages/cli/tests/verify-async-skills-paths.spec.ts packages/cli/tests/check-helpers.spec.ts packages/cli/tests/verify-security-composite-helpers.spec.ts packages/mcp/tests/mcp-server.spec.ts packages/mcp/tests/m2-tools-gates.spec.ts packages/mcp/tests/m2-tools-registrars.spec.ts tests/steps/chg-099-root-bdd.spec.ts && pnpm run verify:example"` exits `0` |
| `TSK-099-04` | `packages/core/src/init/agent-templates.ts` (`agent-qa-engineer`, `agent-developer`, `agent-auditor`, `agent-adversary`) + `pnpm run sync:agents` across all 5 IDEs + `agent-native-configs-drift.spec.ts`; holistic v7.1.0 GitHub Page (`site/index.html`, `site/dashboard.html`, `site/llms*.txt`, `site/sitemap.xml`, `scripts/generate-site-artifacts.ts`), Zensical `docs/` (`docs/index.md`, `docs/roadmap.md`), all READMEs (`README.md`, `packages/{core,cli,mcp}/README.md`, `process/README.md`), `manuals/man-user-aisdlc.md` (`UC-099-AST-ANTI-VACUOUS-TEST-GATE` in `use-cases-covered`) + `manuals/man-prod-aisdlc.md`, `process/{09,10,11}_*.md`, SemVer bump `7.0.0 -> 7.1.0`, and `chg-091-manuals-and-site.spec.ts` / `tests/steps/chg-091-helpers.ts` alignment | `AUTONOMOUS` | All 5 IDE configs, holistic v7.1.0 GitHub Page (16 Quality Gates, 35 MCP tools), Zensical docs, READMEs, manuals (`UC-099`), process docs, and SemVer `7.1.0` alignment tests pass with zero drift; `"pnpm run sync:agents && pnpm test -- packages/core/tests/agent-native-configs-drift.spec.ts packages/core/tests/manual-schemas.spec.ts packages/core/tests/chg-091-manuals-and-site.spec.ts && pnpm run site:generate && pnpm run docs:stage && pnpm run check:fix && pnpm run typecheck && pnpm test && pnpm run verify:quality && pnpm run verify:test-quality && pnpm run verify:all"` exits `0` |

---
id: DESIGN-CHG-099-AST-ANTI-VACUOUS-TEST-GATE
type: spec-design
change-id: CHG-099-AST-ANTI-VACUOUS-TEST-GATE
title: "Technical Design: Dedicated Gate 16 Polyglot AST Anti-Vacuous Test Quality Verifier"
version: "1.0.0"
schema-version: "1.0"
handoff: "HOF-CHG-099-AST-ANTI-VACUOUS-TEST-GATE"
architecture-component: "CMP-083-PDAC-V03-ENGINE"
enclave: "SEC-ENC-DMZ"
status: draft
pdac-scope: cited
contracts:
  - component: "CMP-083-PDAC-V03-ENGINE"
    interface: "PolyglotTestQualityEngine"
    methods:
      - "discoverConfinedTestFiles"
      - "sanitizeTestName"
      - "analyzeTsJsTestSource"
      - "analyzePolyglotTestSource"
      - "stripCommentsAndStringsLinear"
      - "verifyTestQuality"
  - component: "CMP-083-PDAC-V03-ENGINE"
    interface: "DedicatedGate16Adapter"
    methods:
      - "runVerifyTestQuality"
      - "buildTestQualityViolations"
      - "emitTestQualityJson"
      - "printTestQualityConsole"
      - "auditTestQualityGate"
      - "registerVerifyTestQualityTool"
  - component: "CMP-083-PDAC-V03-ENGINE"
    interface: "TestQualityDirectiveAndReleaseSynchronizer"
    methods:
      - "SPECIALIZED_AGENT_TEMPLATES"
      - "STANDARD_AISDLC_SCRIPTS"
citations:
  - id: UC-099-AST-ANTI-VACUOUS-TEST-GATE
    digest: sha256:e0e02916ae0e48ec82d1393debc3d82e20e7f7f73469d495c7387e901612ae2b
    comment: Primary use case.
  - id: FR-099-AST-ANTI-VACUOUS-TEST-GATE-001
    digest: sha256:57b79047e32c1cb0df733ed022ed5290fbe94db96fea5a658f00039a56a059f2
    comment: Functional requirements for dedicated Gate 16, 6-language static analysis, self-dogfooding, and v7.1.0 docs.
  - id: SB-099-NOMINAL-POLYGLOT-TEST-QUALITY-VERIFICATION
    digest: sha256:9a835e41050be79d5149009833352559851f2a4be4a103061913bdc0bc5e2835
    comment: Nominal polyglot test quality verification scenario.
  - id: SB-099-FAIL-VACUOUS-AND-TAUTOLOGICAL-TESTS
    digest: sha256:026e32b2eec114abd995dd4c6467f37203244719fe5d4e32d1ad29f18b24f1d8
    comment: Fail-closed vacuous and tautological test detection scenario.
  - id: SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE
    digest: sha256:a1cea10631d2e964dda3d3eff7bdce948d19d010f723c8fc0c92cb476e054941
    comment: Path confinement, 2 MiB cap, linear pure-static analysis, and evasion resistance.
  - id: PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION
    digest: sha256:acb7cc15f8b83c7e94b660b1f257d42613dea4b43cc23406cb08f6e7cfe27e5b
    comment: Workspace-relative POSIX diagnostics, sanitized testName, and zero raw test source echo.
  - id: CMP-083-PDAC-V03-ENGINE
    digest: sha256:cdd603a79bdaffa86d8c3497098b5a89de9cf5d3d144f30359e01a0ba330954d
    comment: Existing Level 2 verifier engine extended per YAGNI.
---

# Technical Design: CHG-099-AST-ANTI-VACUOUS-TEST-GATE

## 1. Architectural Mapping & YAGNI Reuse (`profile: minor`, SemVer `7.0.0 -> 7.1.0`)
Maps strictly to existing Level 2 component `CMP-083-PDAC-V03-ENGINE` (`specs/architecture/CMP-083-PDAC-V03-ENGINE.md`, child of `CMP-CORE`, enclave `SEC-ENC-DMZ`) with CLI and MCP driving adapters in `packages/cli` (`CMP-CLI`) and `packages/mcp` (`CMP-MCP-SERVER`). Per YAGNI, zero new speculative `CMP-*` components and zero breaking changes to existing JSON Schemas in `schemas/` are introduced.

| Layer / Module | Target Files | Responsibility |
| :--- | :--- | :--- |
| Polyglot Anti-Vacuous Test Engine (`TSK-099-01`) | `packages/core/src/verifiers/test-quality.ts`, `packages/core/src/verifiers/test-quality-polyglot.ts`, `packages/core/src/types/index.ts`, `packages/core/src/index.ts`, `specs/architecture/CMP-083-PDAC-V03-ENGINE.md` | Confined test file discovery (`isPolyglotUnitTestFile` skipping `.feature` files up front, skipping `EXCLUDED_TEST_DIRS` before symlink inspection, failing closed with `UNSAFE_TEST_PATH` on any symlink inside non-excluded paths + all-ancestor `fs.lstatSync` + post-`realpathSync` `.git/` denylist + Windows drive normalization, `<= 2 MiB` cap, pure static analysis only — never `eval`/import); native `ts-morph` AST analyzer for `.ts`/`.tsx`/`.js`/`.jsx`/`.mjs`/`.cjs` (`it`, `test`, `it.each`, `test.each`, skipping `.skip`/`.todo`) with pure literal unary/binary folding, unreassigned `const`/`let` primitive folding, negated/unary literal matchers, no-op `catch` detection with `finally {}` exemption, and strict assertion allowlist; linear comment-/string-stripped structural scanner with bounded $O(n)$ local literal folding for Python, Go, Rust, C#, and Java; 5 defect classes + `PRIV-REQ-099-01` bounded POSIX diagnostics with lightweight email/token redaction; Gate 15 `CMP-083` `architecture-boundaries.source-paths` & `verification[]` sync. |
| Dedicated Gate 16 CLI, MCP & Composite Runners (`TSK-099-02`) | `packages/cli/src/commands/verify.ts`, `packages/cli/src/commands/check.ts`, `packages/cli/src/index.ts`, `packages/core/src/init/index.ts`, `package.json`, `packages/mcp/src/tools/verification.ts`, `packages/mcp/src/tools/composite-gates.ts` | Expose `aisdlc verify test-quality`, root `"verify:test-quality"`, `STANDARD_AISDLC_SCRIPTS['verify:test-quality']`, Gate 16 in `collectSyncNonAsyncGates` & `VERIFY_ALL_GATES_LIST`, `auditTestQualityGate` in `aisdlc check`, MCP `verify_test_quality` (`registerVerifyTestQualityTool` via `executeSecuredTool(..., { strictConfinement: true })` reusing `resolveStrictConfinedRoot` from `packages/mcp/src/tools/security.ts`), and Gate 16 (`testQuality`) in `runExtendedGates` (`composite-gates.ts`). |
| Self-Dogfooding & Impacted Test Suites (`TSK-099-03`) | `packages/core/tests/test-quality.spec.ts`, `packages/core/tests/fixtures/tests/unit/sample.spec.ts`, `examples/sentinel-core/tests/benchmarks/latency_benchmark.spec.ts`, `packages/cli/tests/{verify-json,verify-async-skills-paths,check-helpers,verify-security-composite-helpers}.spec.ts`, `packages/mcp/tests/{mcp-server,m2-tools-gates,m2-tools-registrars}.spec.ts`, `tests/steps/chg-099-root-bdd.spec.ts` | Remediate the 2 genuinely vacuous existing repo tests (`packages/core/tests/fixtures/tests/unit/sample.spec.ts` and `examples/sentinel-core/tests/benchmarks/latency_benchmark.spec.ts`), prove `pnpm run verify:test-quality` exits `0` (0 violations) on AI-SDLC and `examples/sentinel-core`, align gate-count and tool-count assertions (`15 -> 16` gates, `34 -> 35` MCP tools), and bind root BDD scenarios (`SB-099-*`, `LC-099-*`, `SEC-REQ-099-01`, `PRIV-REQ-099-01`). |
| 5-IDE Directives, Holistic v7.1.0 Site/Docs/Manuals & SemVer `7.1.0` (`TSK-099-04`) | `packages/core/src/init/agent-templates.ts`, 5 IDE configs via `pnpm run sync:agents`, `site/{index.html,dashboard.html,llms.txt,llms-full.txt,sitemap.xml}`, `scripts/generate-site-artifacts.ts`, `docs/{index.md,roadmap.md}`, `README.md`, `packages/{core,cli,mcp}/README.md`, `process/{README,09_*,10_*,11_*}.md`, `manuals/man-{user,prod}-aisdlc.md`, `package.json` & `packages/*/package.json` (`7.0.0 -> 7.1.0`), `packages/core/tests/chg-091-manuals-and-site.spec.ts`, `tests/steps/chg-091-helpers.ts` | Synchronize 5-IDE specialist directives (`agent-qa-engineer`, `agent-developer`, `agent-auditor`, `agent-adversary`), deliver holistic v7.1.0 product website, manuals (`UC-099-AST-ANTI-VACUOUS-TEST-GATE` in `man-user-aisdlc.md`), process docs, READMEs, and SemVer `7.1.0` alignment. |

### 1.1 Component Interaction & Dedicated Gate 16 Sequence (Mermaid)

```mermaid
flowchart LR
    CLI["@aisdlc/cli\naisdlc verify test-quality (Gate 16)\naisdlc verify all (Gates 1-16)\naisdlc check"] --> TQ["verifiers/test-quality.ts\n(Confined discovery + ts-morph AST\nfor TS/JS + 5 defect classes)"]
    MCP["@aisdlc/mcp\nverify_test_quality (strictConfinement)\nverify({ profile: 'full' })"] --> TQ
    TQ --> DISC["verifiers/test-discovery.ts +\narchitecture-verification.ts\n(isPolyglotUnitTestFile + all-ancestor confinement)"]
    TQ --> POLY["verifiers/test-quality-polyglot.ts\n(Linear comment/string-stripped scanners:\nPython, Go, Rust, C#, Java)"]
```

```mermaid
sequenceDiagram
    participant Caller as Gate 16 (CLI verify test-quality / verify all / check / MCP verify_test_quality)
    participant TQ as test-quality.ts
    participant POLY as test-quality-polyglot.ts

    Caller->>TQ: verifyTestQuality({ rootDir })
    TQ->>TQ: discoverConfinedTestFiles(rootDir) [isPolyglotUnitTestFile, EXCLUDED_TEST_DIRS pre-filter, all-ancestor lstatSync, realpathSync, .git denylist, <= 2 MiB]
    loop Each confined test file
        alt TS / TSX / JS / JSX / MJS / CJS
            TQ->>TQ: analyzeTsJsTestSource(relPath, content) [native ts-morph AST: it/test/it.each/test.each, skip .skip/.todo]
        else Python / Go / Rust / C# / Java
            TQ->>POLY: analyzePolyglotTestSource(relPath, content, lang) [stripCommentsAndStringsLinear + structural scanner]
        end
    end
    TQ-->>Caller: TestQualityVerificationResult (POSIX relative paths + bounded sanitized testName <= 80 chars + fixed messages)
```

## 2. Contracts & Modular Helper Decomposition (Contract-Only)
Every new or modified function MUST adhere strictly to `quality-policy.yaml`: `CC <= 10`, `Cognitive <= 15`, `LOC <= 40`, and `MI >= 50`. Export pure testable helpers so unit tests directly cover every branch for clean-CI Gate 1 compliance.

### 2.1 Types & Polyglot Anti-Vacuous Test Engine (`TSK-099-01`)
Added to `packages/core/src/types/index.ts` and exported via `packages/core/src/index.ts`:
- `TestQualityLanguage = 'typescript' | 'javascript' | 'python' | 'go' | 'rust' | 'csharp' | 'java'`
- `TestQualityViolationCode = 'TAUTOLOGICAL_ASSERTION' | 'ASSERTIONLESS_TEST' | 'SWALLOWED_EXCEPTION' | 'TRIVIAL_EMPTY_TEST' | 'NO_SUT_COUPLING_TEST' | 'FILE_SIZE_LIMIT_EXCEEDED' | 'UNSAFE_TEST_PATH'`
- `TestQualityViolation`: `{ code: TestQualityViolationCode; file: string; line: number; testName: string; language: TestQualityLanguage; message: string }` (strictly bounded safe structural metadata — zero raw source snippets or secrets per `PRIV-REQ-099-01`).
- `TestQualityVerificationOptions`: `{ rootDir: string }`
- `TestQualityVerificationResult`: `{ success: boolean; filesScanned: number; testsAnalyzed: number; violationsCount: number; violations: TestQualityViolation[] }`

Core engine decomposition across `packages/core/src/verifiers/test-quality.ts` and `packages/core/src/verifiers/test-quality-polyglot.ts`:
- **Confined Discovery (`discoverConfinedTestFiles`)**:
  - Reuses `isPolyglotUnitTestFile` (`./test-discovery.js`) to skip `.feature` files up front, and `assertAllAncestorConfinedFile` / `normalizeDrivePath` (`./architecture-verification.js`) to recursively discover test files across `.ts`, `.tsx`, `.js`, `.jsx`, `.mjs`, `.cjs`, `.py`, `.go`, `.rs`, `.cs`, and `.java`.
  - Skips `EXCLUDED_TEST_DIRS` (`.git`, `node_modules`, `.aisdlc`, `dist`, `build`, `coverage`, `target`, `.venv`, `venv`, `bin`, `obj`, `site`, `docs`) *before* symlink inspection, and fails closed (`UNSAFE_TEST_PATH`) on any symlink/junction inside non-excluded paths via all-ancestor `fs.lstatSync` and post-`fs.realpathSync` containment + `.git/` denylist; checks `fs.statSync(fullPath).size <= 2 * 1024 * 1024` (`2 MiB`) before reading, failing closed with `FILE_SIZE_LIMIT_EXCEEDED` on oversized files without disclosing external symlink targets or host paths.
  - Pure static file reads (`fs.readFileSync(..., 'utf8')`) — zero `eval`, `new Function`, dynamic `import()`, or child-process execution.
- **Privacy-Minimized Metadata (`sanitizeTestName`)**:
  - Strips ASCII control characters (`[\u0000-\u001f\u007f]`), applies lightweight email/token redaction (redacting email patterns and bearer/secret-like tokens), collapses whitespace, trims, and truncates to `<= 80` characters (falling back to `'<anonymous>'` when empty). Fixed deterministic messages per `TestQualityViolationCode`; never interpolates raw test body lines, assertion expressions, or secrets.
- **Native `ts-morph` AST Analyzer (`analyzeTsJsTestSource`)**:
  - Parses in-memory via `new Project({ useInMemoryFileSystem: true, skipAddingFilesFromTsConfig: true })` (or shared single in-memory `Project` creating/removing transient `SourceFile`s to stay fast and memory-bounded).
  - Locates test case calls (`it(...)`, `test(...)`, `it.only(...)`, `test.only(...)`, `it.each(...)(...)`, `test.each(...)(...)`), explicitly skipping `.skip` and `.todo` calls.
  - Because parsing operates on the real TypeScript/JavaScript AST, vacuous patterns inside string literals, template literals, or comments are structurally invisible and produce zero false positives.
  - Evaluates all 5 defect classes per test callback body:
    1. `TRIVIAL_EMPTY_TEST`: block body has 0 executable statements (`() => {}`, comment-only body).
    2. `SWALLOWED_EXCEPTION`: `CatchClause` inside test body that is empty, comment-only, or contains only no-op/swallow statements (`void`, `return`, `console.*`) without an assertion, `fail()`, `throw`, or asserted state flag assignment; explicitly exempts `CatchClause` nodes nested inside a `TryStatement`'s `finally {}` block so cleanup `try { ... } catch {}` inside `finally {}` never triggers false positives.
    3. `TAUTOLOGICAL_ASSERTION`:
       - Literal/constant tautologies (`expect(true).toBe(true)`, `expect(1).toBe(1)`, `expect('a').toEqual('a')`, `expect(true).toBeTruthy()`, `expect(false).toBeFalsy()`, `assert.ok(true)`, `assert.strictEqual(1, 1)`) plus negated/unary literal matchers (`expect(true).not.toBe(false)`, `expect(null).toBeNull()`, `expect(undefined).toBeUndefined()`, `expect(1).toBeDefined()`).
       - Pure literal unary/binary expression folding (`1 + 1`, `!false`, `'a' + 'b'`, `-1`).
       - Self-comparisons (`expect(x).toBe(x)`, `expect(a.b).toEqual(a.b)`, `assert.strictEqual(x, x)`).
       - Unreassigned local literal constant folding: tracks `const` and unreassigned `let` bindings initialized directly to primitive literals (`true`, `false`, numbers, strings, `null`, `undefined`, or folded pure literal expressions) within the test/enclosing scope (`const ok = true; expect(ok).toBe(true)`, `let n = 1 + 1; expect(n).toBe(2)`).
    4. `ASSERTIONLESS_TEST`: non-empty test body with zero recognized assertion/test-fail/BDD-runner primitives (`expect`, `assert`, `assert.*`, `should`, `toThrow`, `executeBddFeature`, `runBddScenario`, `expectError`, `fail`) and no call to a strictly file-local `assert*`/`expect*` helper whose own AST body asserts or throws (blanket `verify*` and `check*` calls are strictly NOT recognized as assertions).
    5. `NO_SUT_COUPLING_TEST`: test body whose assertions evaluate strictly local literals/constants and whose body references zero imported symbols, external runtime/module/global APIs (`fs`, `path`, `process`, `child_process`, `fetch`, `Date`, `crypto`, `Buffer`, `URL`, `Error`, `JSON`, etc.), or enclosing suite/module-level SUT/helper bindings.
- **Linear Polyglot Structural Scanner (`test-quality-polyglot.ts` — `stripCommentsAndStringsLinear`, `analyzePolyglotTestSource`)**:
  - Single-pass $O(n)$ character state machine (`stripCommentsAndStringsLinear`) that replaces comments (`//`, `/* */`, `#`) and string literals (`"..."`, `'...'`, triple-quoted Python strings, raw/backtick Go/Rust/C# strings) with spaces while preserving `\n` so 1-indexed line numbers remain exact and zero catastrophic regex backtracking (ReDoS) can occur.
  - Bounded $O(n)$ single-pass local literal binding folding for immutable/unreassigned local primitive literal bindings within each test function body.
  - Extracts test functions/methods per language: Python (`def test_*`), Go (`func Test*`), Rust (`#[test] fn *`), C# (`[Fact]`/`[Theory]`/`[Test]` method), Java (`@Test` method).
  - Evaluates all 5 defect classes using bounded linear checks: `TRIVIAL_EMPTY_TEST` (`pass`, `...`, empty `{}`), `SWALLOWED_EXCEPTION` (`except`/`catch` blocks that are empty, comment-only, or contain only no-op/swallow statements `pass`, `...`, `return`, `void`, `console.*` without an assertion/`fail()`/`throw`/asserted state flag, explicitly exempting `catch`/`except` nested inside `finally {}` cleanup blocks), `TAUTOLOGICAL_ASSERTION` (literal/constant tautologies including folded pure literal unary/binary expressions and local literal bindings, plus self-comparisons across each language's native assertion APIs), `ASSERTIONLESS_TEST` (no recognized genuine assertion/test-fail primitive: `assert`, `assert.*`, `pytest.raises`, `t.Fatal`/`t.Error`/`t.Fail`, `Assert.*`, `assert!`/`assert_eq!`/`assert_ne!`, `#[should_panic]`, `fail`, `should`, `expect`, `toThrow`, `expectError` — explicitly excluding blanket `verify*`/`check*`), and `NO_SUT_COUPLING_TEST` (assertions evaluate only literals/local constants with zero external/imported/SUT call).
- **Gate 15 Architectural Boundary Sync (`specs/architecture/CMP-083-PDAC-V03-ENGINE.md`)**:
  - As soon as `packages/core/src/verifiers/test-quality.ts`, `packages/core/src/verifiers/test-quality-polyglot.ts`, and `packages/core/tests/test-quality.spec.ts` are created in `TSK-099-01`, `specs/architecture/CMP-083-PDAC-V03-ENGINE.md` MUST be updated so `architecture-boundaries.source-paths` includes `packages/core/src/verifiers/test-quality.ts` and `packages/core/src/verifiers/test-quality-polyglot.ts`, and `verification[]` includes `packages/core/tests/test-quality.spec.ts` (preserving Gate 15 `verify:architecture` compliance).

### 2.2 Dedicated Gate 16 CLI, MCP & Composite Runners (`TSK-099-02`)
- **CLI (`packages/cli/src/commands/verify.ts`, `packages/cli/src/index.ts`, `packages/cli/src/commands/check.ts`)**:
  - Add `runVerifyTestQuality`, `buildTestQualityViolations`, `emitTestQualityJson`, and `printTestQualityConsole` (gate name `'test-quality'`, options `--root`, `--json`, `--format`, `--silent`).
  - Register `aisdlc verify test-quality` in `packages/cli/src/index.ts`, `"verify:test-quality": "tsx packages/cli/src/index.ts verify test-quality"` in root `package.json`, and `'verify:test-quality': 'aisdlc verify test-quality'` in `STANDARD_AISDLC_SCRIPTS` (`packages/core/src/init/index.ts`).
  - Wire Gate 16 into CLI `aisdlc verify all`: `testQuality: { success: runVerifyTestQuality({ root, silent: isSilent, json: false }) }` in `collectSyncNonAsyncGates` and `{ key: 'testQuality', title: '  16. Anti-Vacuous Test Quality (AST):         ' }` in `VERIFY_ALL_GATES_LIST`.
  - Wire `auditTestQualityGate(rootDir)` into `collectPreflightGates` in `packages/cli/src/commands/check.ts`.
- **MCP (`packages/mcp/src/tools/verification.ts`, `packages/mcp/src/tools/composite-gates.ts`)**:
  - Add `registerVerifyTestQualityTool` exposing `verify_test_quality` (`{ root: z.string().optional() }`) inside `registerVerificationTools`, invoking `executeSecuredTool(..., { strictConfinement: true })` (reusing `resolveStrictConfinedRoot` from `packages/mcp/src/tools/security.ts` so external/`..` roots fail closed with fixed sanitized rejection and zero raw path echo in response or `mcp-audit.jsonl`).
  - Wire `verifyTestQuality({ rootDir: root })` into `runExtendedGates` (`packages/mcp/src/tools/composite-gates.ts`) as `{ name: 'test-quality', success: tq.success, summary: ... }`.

### 2.3 Self-Dogfooding (`TSK-099-03`), 5-IDE Parity & Holistic v7.1.0 Release (`TSK-099-04`)
- **`TSK-099-03`**: Remediate the 2 genuinely vacuous existing repo tests (`packages/core/tests/fixtures/tests/unit/sample.spec.ts` and `examples/sentinel-core/tests/benchmarks/latency_benchmark.spec.ts`); run `pnpm run verify:test-quality` against AI-SDLC and `examples/sentinel-core` proving 0 violations; update impacted gate/tool-count specs (`verify-json.spec.ts`, `verify-async-skills-paths.spec.ts`, `check-helpers.spec.ts`, `verify-security-composite-helpers.spec.ts`, `mcp-server.spec.ts`, `m2-tools-gates.spec.ts`, `m2-tools-registrars.spec.ts` `16 -> 17` / `34 -> 35`); add `tests/steps/chg-099-root-bdd.spec.ts`.
- **`TSK-099-04`**: Update `agent-templates.ts` (`agent-qa-engineer`, `agent-developer`, `agent-auditor`, `agent-adversary`) + `pnpm run sync:agents`; update the cohesive v7.1.0 GitHub Page (`site/index.html`, `site/dashboard.html`, `site/llms*.txt`, `site/sitemap.xml`, `scripts/generate-site-artifacts.ts`), Zensical `docs/` (`docs/index.md`, `docs/roadmap.md`), READMEs (`README.md`, `packages/{core,cli,mcp}/README.md`, `process/README.md`), `manuals/man-user-aisdlc.md` (`UC-099-AST-ANTI-VACUOUS-TEST-GATE` in `use-cases-covered`) + `manuals/man-prod-aisdlc.md`, `process/{09,10,11}_*.md`, bump SemVer `7.0.0 -> 7.1.0`, and align `chg-091-manuals-and-site.spec.ts` / `tests/steps/chg-091-helpers.ts`.

## 3. Security, Privacy & Additive Minor Invariants
- **Additive Minor Contract (`SemVer 7.0.0 -> 7.1.0`, Zero Breaking Schema Changes)**: Gate 16 requires zero changes to `schemas/` JSON Schemas.
- **Confinement, Size Cap & Pure-Static Bounds (`SEC-REQ-099-01`, `CWE-22`, `CWE-59`, `CWE-94`, `CWE-400`, `CWE-1333`, `CWE-693`)**: All-ancestor `lstatSync` no-symlink + post-`realpathSync` `.git/` denylist + Windows drive normalization; MCP `verify_test_quality` `strictConfinement: true` (`resolveStrictConfinedRoot`); `<= 2 MiB` byte cap; $O(n)$ linear comment/string stripping with zero dynamic regex backtracking; zero code execution or dynamic imports; enforced across all 3 composite runners.
- **Data Minimization (`PRIV-REQ-099-01`, GDPR Art. 5(1)(c)/25)**: Workspace-relative POSIX paths only; bounded sanitized `testName` (`<= 80` chars, control chars stripped); fixed deterministic violation messages; zero raw test body lines, credentials, PII fixtures, host paths, OS usernames, raw MCP `root`, or raw confinement `err.message` in CLI, MCP, or `mcp-audit.jsonl`.

## 4. License Policy Compliance (`license-policy.yaml`)
- Zero new external dependencies introduced.

## 5. Revision History

| Version | Date | Author | Description | Reference |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-30 | agent-system-architect | Initial contract-first technical design for CHG-099 Gate 16 polyglot AST anti-vacuous test quality verifier | CHG-099-AST-ANTI-VACUOUS-TEST-GATE |
| **1.1.0** | 2026-12-30 | agent-system-architect | Checkpoint 1 Round-1 remediation: narrowed assertion allowlist (removed blanket verify*/check*), closed AST/polyglot evasions + finally {} catch exemption, email/token redaction, isPolyglotUnitTestFile pre-filter, Gate 15 CMP-083 boundary sync, and 2 existing vacuous repo tests remediation | CHG-099-AST-ANTI-VACUOUS-TEST-GATE |

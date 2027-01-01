---
id: CHG-099-AST-ANTI-VACUOUS-TEST-GATE
type: spec-change-proposal
title: "Dedicated Gate 16 Polyglot AST Anti-Vacuous Test Quality Verifier"
status: draft
author: "agent-system-architect"
handoff: "HOF-CHG-099-AST-ANTI-VACUOUS-TEST-GATE"
pdac-scope: cited
citations:
  - id: UC-099-AST-ANTI-VACUOUS-TEST-GATE
    digest: sha256:e0e02916ae0e48ec82d1393debc3d82e20e7f7f73469d495c7387e901612ae2b
    comment: Primary use case driving this v7.1.0 additive minor increment.
  - id: FR-099-AST-ANTI-VACUOUS-TEST-GATE-001
    digest: sha256:57b79047e32c1cb0df733ed022ed5290fbe94db96fea5a658f00039a56a059f2
    comment: Normative functional requirement for dedicated Gate 16 across 6 language ecosystems.
  - id: SB-099-NOMINAL-POLYGLOT-TEST-QUALITY-VERIFICATION
    digest: sha256:9a835e41050be79d5149009833352559851f2a4be4a103061913bdc0bc5e2835
    comment: Nominal polyglot test quality verification scenario.
  - id: SB-099-FAIL-VACUOUS-AND-TAUTOLOGICAL-TESTS
    digest: sha256:026e32b2eec114abd995dd4c6467f37203244719fe5d4e32d1ad29f18b24f1d8
    comment: Fail-closed vacuous and tautological test detection scenario.
  - id: SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE
    digest: sha256:a1cea10631d2e964dda3d3eff7bdce948d19d010f723c8fc0c92cb476e054941
    comment: Workspace confinement, 2 MiB cap, pure-static linear analysis, and evasion resistance.
  - id: PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION
    digest: sha256:acb7cc15f8b83c7e94b660b1f257d42613dea4b43cc23406cb08f6e7cfe27e5b
    comment: Workspace-relative POSIX diagnostics, sanitized bounded testName, and zero raw test source echo.
  - id: CMP-083-PDAC-V03-ENGINE
    digest: sha256:ffb326df57f36d51f9df0414eaee9648e77b550bf06387ced0103028d1485d74
    comment: Existing Level 2 verifier engine reused per YAGNI.
---

# Change Proposal: CHG-099-AST-ANTI-VACUOUS-TEST-GATE

## 1. Motivation and Scope (`profile: minor`, SemVer `7.0.0 -> 7.1.0`)
Implements `UC-099-AST-ANTI-VACUOUS-TEST-GATE`, `FR-099-AST-ANTI-VACUOUS-TEST-GATE-001`, `SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE`, and `PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION` as a strictly **additive Minor release (`SemVer 7.0.0 -> 7.1.0`, zero breaking changes to JSON Schemas)**, reusing existing Level 2 component `CMP-083-PDAC-V03-ENGINE` (`packages/core`), `CMP-CLI` (`packages/cli`), and `CMP-MCP-SERVER` (`packages/mcp`) per YAGNI:

1. **Polyglot Anti-Vacuous Test Engine (`TSK-099-01`)**:
   - Implement `packages/core/src/verifiers/test-quality.ts` (TypeScript/JavaScript native `ts-morph` AST analyzer + confined test discovery) and `packages/core/src/verifiers/test-quality-polyglot.ts` (linear comment- and string-stripped structural scanners for Python, Go, Rust, C#, and Java).
   - Enforce workspace confinement (reusing `isPolyglotTestArtifact`, all-ancestor `fs.lstatSync` no-symlink checks, post-`fs.realpathSync` `.git/` denylist, Windows case-insensitive drive normalization, `<= 2 MiB` per-file byte cap, skipping excluded build/vendor directories, pure static analysis with zero `eval`/`import`).
   - Detect and fail closed on all 5 vacuous/useless test defect classes: `TAUTOLOGICAL_ASSERTION`, `ASSERTIONLESS_TEST`, `SWALLOWED_EXCEPTION` (permitting `finally {}` cleanup), `TRIVIAL_EMPTY_TEST`, and `NO_SUT_COUPLING_TEST`, emitting strictly privacy-minimized metadata (`file`, `line`, bounded sanitized `testName <= 80 chars`, `code`, fixed message) with zero raw test source lines or secrets.
2. **Dedicated Gate 16 CLI, MCP & Composite Runners (`TSK-099-02`)**:
   - Expose CLI `aisdlc verify test-quality` (`packages/cli/src/commands/verify.ts`, `packages/cli/src/index.ts`), root `package.json` `"verify:test-quality"`, and `STANDARD_AISDLC_SCRIPTS['verify:test-quality']` (`packages/core/src/init/index.ts`).
   - Orchestrate Gate 16 across all three composite runners: CLI `aisdlc verify all` (`collectSyncNonAsyncGates` + `VERIFY_ALL_GATES_LIST`), CLI pre-flight `aisdlc check` (`auditTestQualityGate` in `packages/cli/src/commands/check.ts`), and MCP `verify({ profile: "full" })` (`runExtendedGates` in `packages/mcp/src/tools/composite-gates.ts`).
   - Register MCP tool `verify_test_quality` (`registerVerifyTestQualityTool` in `packages/mcp/src/tools/verification.ts`) via `executeSecuredTool(..., { strictConfinement: true })` reusing `resolveStrictConfinedRoot` (`packages/mcp/src/tools/security.ts`).
3. **Self-Dogfooding & Impacted Test Suites (`TSK-099-03`)**:
   - Verify `pnpm run verify:test-quality` exits `0` (0 violations) across AI-SDLC's own repository and `examples/sentinel-core` (remediating any genuinely vacuous test if discovered).
   - Update impacted gate-count and tool-count test suites (`packages/cli/tests/{verify-json,verify-async-skills-paths,check-helpers,verify-security-composite-helpers}.spec.ts`, `packages/mcp/tests/{mcp-server,m2-tools-gates,m2-tools-registrars}.spec.ts`) and add root BDD bindings in `tests/steps/chg-099-root-bdd.spec.ts`.
4. **5-IDE Agent Directives, Holistic v7.1.0 GitHub Page/Docs/Manuals & SemVer `7.1.0` (`TSK-099-04`)**:
   - Update `packages/core/src/init/agent-templates.ts` (`agent-qa-engineer`, `agent-developer`, `agent-auditor`, `agent-adversary`) and synchronize all 5 IDEs via `pnpm run sync:agents` (verified by `agent-native-configs-drift.spec.ts`).
   - Update the complete cohesive v7.1.0 GitHub Page (`site/index.html`, `site/dashboard.html`, `site/llms*.txt`, `site/sitemap.xml`, `scripts/generate-site-artifacts.ts`), Zensical `docs/` (`docs/index.md`, `docs/roadmap.md`), all READMEs (`README.md`, `packages/{core,cli,mcp}/README.md`, `process/README.md`), `manuals/man-user-aisdlc.md` (adding `UC-099-AST-ANTI-VACUOUS-TEST-GATE` to `use-cases-covered`) + `manuals/man-prod-aisdlc.md`, `process/{09,10,11}_*.md`, bump SemVer `7.0.0 -> 7.1.0`, and align `chg-091-manuals-and-site.spec.ts` / `tests/steps/chg-091-helpers.ts`.

**Explicit Non-Goals**:
- Zero breaking changes to existing JSON Schemas in `schemas/`.
- Dynamic test execution, coverage instrumentation, or mutation testing remain in Gate 4 (`aisdlc verify testing`) and are not duplicated by Gate 16.

## 2. Evaluated External Dependencies
- None. Uses existing Node.js built-ins (`fs`, `path`) and `ts-morph` already approved under `license-policy.yaml`.

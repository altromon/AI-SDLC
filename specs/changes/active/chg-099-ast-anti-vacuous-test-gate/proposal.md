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
    digest: sha256:63aee756a5ad3fb00d2bfd2fa60a9844b10ee4c7738918dfbc1f7a0d118679f9
    comment: Primary use case driving this v7.1.0 additive minor increment.
  - id: FR-099-AST-ANTI-VACUOUS-TEST-GATE-001
    digest: sha256:992f42eb363a123a1b9cf9462ef941dba0ed2040676092489fdbc266005b6119
    comment: Normative functional requirement for dedicated Gate 16 across 6 language ecosystems.
  - id: SB-099-NOMINAL-POLYGLOT-TEST-QUALITY-VERIFICATION
    digest: sha256:c2a364f2279c59a9928cb17bb6dd241b80e2200953e8884d424df02a38bd6f3e
    comment: Nominal polyglot test quality verification scenario.
  - id: SB-099-FAIL-VACUOUS-AND-TAUTOLOGICAL-TESTS
    digest: sha256:450f35ef5a638db3b50a3735bbaa05b9a8a288181efe1bf36df5907b1b33bc39
    comment: Fail-closed vacuous and tautological test detection scenario.
  - id: SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE
    digest: sha256:72c54fda71b3c2bf2e9f318ef92e8e47f895aa6f55b92faaf60c8043757a3292
    comment: Workspace confinement, 2 MiB cap, pure-static linear analysis, and evasion resistance.
  - id: PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION
    digest: sha256:58b80bdb97437136e9bec6e446142f1b0a784a1694e6611ddcaf84413c129071
    comment: Workspace-relative POSIX diagnostics, sanitized bounded testName, and zero raw test source echo.
  - id: CMP-083-PDAC-V03-ENGINE
    digest: sha256:cf078664628b595b16ee6c8eeb8a2a2ba71e8b3c3ff32c967b1db4f135e4d056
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

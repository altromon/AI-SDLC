---
id: CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE
type: spec-change-proposal
title: "Architecture Verification Coverage for Minimal and Full arc42"
status: draft
author: "agent-system-architect"
handoff: "HOF-CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE"
pdac-scope: cited
citations:
  - id: UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
    digest: sha256:d73577b136fc2c15202553f00c3e7205759eaf3f4412d0e11c23cafc88850291
    comment: Primary use case driving this increment.
  - id: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
    digest: sha256:2a25854e19ca202d569b9f9b993caf371c3984fb584a2b924d7b693e11c5b92c
    comment: Normative functional requirement across minimal and full arc42 profiles.
  - id: SB-098-NOMINAL-ARCHITECTURE-VERIFICATION-COVERAGE
    digest: sha256:75718e15d89424a1ec806a2e56fd73ec82fe7a071b30ae4107b0da501a28fde8
    comment: Nominal architecture verification coverage scenario.
  - id: SB-098-FAIL-ARCHITECTURE-VERIFICATION-GAPS
    digest: sha256:d3ae04e8d7f5b58795fcfa4cac3c7e30cd14c3aa3c5717b2a66397157f9ea37e
    comment: Fail-closed architecture verification gaps scenario.
  - id: SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY
    digest: sha256:140fe443f7c265089e412cb98d6e18a461b7e2f5b27f93c7596490962659fa8a
    comment: Workspace confinement, ReDoS-safe glob evaluation, and anti-spoofing gate integrity.
  - id: PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION
    digest: sha256:bb6b2fdabb4e1b2408790569ee2d704995bdb4f695d93fbfc5d6b67ebb1232b1
    comment: Workspace-relative POSIX diagnostics and bounded metadata data minimization.
  - id: CMP-083-PDAC-V03-ENGINE
    digest: sha256:dc96929057dcbbbd750a2ad80b3aad08973accc1ff4870acd614bda8bb984246
    comment: Existing Level 2 verifier/schema engine reused per YAGNI.
---

# Change Proposal: CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE

## 1. Motivation and Scope
Implements `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE`, `FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001`, `SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY`, and `PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION` within existing component `CMP-083-PDAC-V03-ENGINE` (consuming `packages/core/src/code-graph/`):

1. **Additive Closed Schemas for All 13 `minimal` + `full` arc42 Sections (`TSK-098-01`)**:
   - Extend the 3 existing `minimal` schemas (`introduction-and-goals.schema.json`, `component.schema.json`, `adr.schema.json`) with backward-compatible optional `verification[]` (plus optional `architecture-boundaries` on `component.schema.json`).
   - Add 10 closed Draft 2020-12 JSON Schemas (`additionalProperties: false`) for the remaining `full` arc42 sections, register all 13 in `TYPE_TO_SCHEMA_MAP` and `STARTER_SCHEMAS_MAP`, and synchronize `templates/architecture/*.template.md` and `packages/core/src/init/architecture-templates.ts`.
   - Harden `verifyArtifactsSchemas` so malformed/unsafe YAML frontmatter (duplicate keys, anchors/aliases, `__proto__`) fails closed instead of being silently skipped.
2. **Hardened Architecture Verification & Code-Graph Boundary Fitness Engine (`TSK-098-02`)**:
   - Introduce `packages/core/src/verifiers/architecture-verification.ts` (with linear-time ReDoS-safe glob helper) to dynamically discover only instantiated architecture artifacts under `docs/architecture/` and `specs/architecture/` with strict `repoRoot` confinement (`assertConfinedPath` + symlink & `.git/` rejection) and single-parser YAML reuse (`parseSafeYamlFrontmatter`).
   - Enforce executable `verification[]` test linkage (and active passing evidence), non-empty non-control-character `rationale` on `kind: non-executable`, and `code-graph`-backed `CMP-*` `architecture-boundaries` evaluation (failing closed on zero-matched `source-paths`, `forbidden-dependencies` imports, or cross-component imports escaping `allowed-dependencies`), emitting strictly workspace-relative POSIX paths and bounded safe structural metadata.
3. **Gate, Evidence & CLI/MCP Reporting Integration (`TSK-098-03`)**:
   - Wire `verifyArchitectureCoverage` into `verifyTestingCoverage`, `verifyTraceability`, `EVIDENCE_ALLOWED_TARGET_KINDS` (`validators-citations-evidence.ts`), and CLI/MCP verification outputs while keeping existing repositories without `verification[]` or `architecture-boundaries` 100% backward-compatible.
4. **Specialist Agent Directives & Process Sync (`TSK-098-04`)**:
   - Synchronize `.agent/agents/{agent-system-architect,agent-qa-engineer,agent-auditor,agent-adversary}.md`, `packages/core/src/init/agent-templates.ts`, and `process/05_architecture_arc42_nafv4.md` so `minimal` and `full` architecture verification contracts are authored, RED-tested, and audited in Checkpoints 1 and 2.

**Explicit Non-Goal**: General AST anti-vacuous test assertion auditing is excluded from `CHG-098` and deferred to `CHG-099`.

## 2. Evaluated External Dependencies
- None. Uses existing Node.js built-ins (`fs`, `path`, `crypto`), `ajv`, `js-yaml`, and `ts-morph` already approved under `license-policy.yaml`.

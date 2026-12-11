/**
 * AI-SDLC: Self-Contained Reference Guides for Lifecycle Skills
 * Ensures skills work standalone in consumer repositories without monorepo process/ docs.
 */

import type { SkillReferenceFile } from './agent-templates.js';

export const SKILL_REFERENCES: Record<string, readonly SkillReferenceFile[]> = {
  'aisdlc-greenfield': [
    {
      filename: 'inception-checklist.md',
      content: `# Greenfield Inception Quick Reference

## Phase 0 Discovery Interview (Up to 15 Questions)
1. **Mission & Problem**: Core business problem and measurable success criteria.
2. **Primary Actors (\`ACT-*\`)**: Human roles and external systems.
3. **Interaction Modality (\`ARCH-INTRO-001\`)**: Web UI, Desktop GUI, Console/TUI/CLI, Mobile, or Headless API/SDK (never library-only when human actors exist).
4. **Delivery & Operation Model**: Cloud SaaS, Self-Hosted/On-Premise, Local Desktop/CLI, or SDK package.
5. **Visual Aesthetic Standard**: Bootstrap 5-style responsive Web, modern rounded/elevated Desktop, or colorized rich Console/TUI.
6. **Master Data CRUD**: Foundational catalogs/entities needed to operate core flows without manual DB seeding.
7. **MVP Use Cases (\`UC-*\`) & Quality Goals (\`QR-*\`)**: Strict MVP core vs. roadmap backlog.

## Upstream Artifact Chain (PDaC v0.3 \`UC -> TERM -> LC -> SB\`)
\`ARCH-INTRO-001\` -> \`ACT-*\` / \`JRN-*\` / \`UC-*\` / \`TERM-*\` / \`LC-*\` / \`SB-*\` / \`BR-*\` / \`CON-*\` / \`FR-*\` / \`QR-*\` (\`derived-from\`, closed \`v1alpha2\` schemas, lowercase \`PRODUCT101\` filenames) -> \`agent-expert-user\` (Design Mode) -> \`ACT-THREAT-*\` / \`ABUSE-*\` / \`SEC-REQ-*\` -> \`DATA-ASSET-*\` / \`PRIV-ROPA-*\` / \`PRIV-REQ-*\` -> \`CMP-*\` / \`ARCH-DEP-001\` / \`ADR-*\` -> \`npx aisdlc pdac recite\` & Checkpoint 1 (\`agent-auditor\` || \`agent-adversary\`) -> \`reports/verification-evidence.json\`.
`,
    },
  ],
  'aisdlc-legacy-onboarding': [
    {
      filename: 'retro-inception-and-strangler.md',
      content: `# Legacy / Brownfield Retro-Inception Reference

## Read-Only Baseline Audit Commands
- Licenses & AST Quality: \`npx aisdlc verify licenses\` and \`npx aisdlc report quality\`
- Secrets & SAST: \`npx aisdlc verify security\` (exit code 4 = halt & rotate secrets immediately)
- Privacy & PII: \`npx aisdlc verify privacy\` (exit code 5 = PII in logs/prompts/seeds)

## Bounded Retro-Inception Rules (PDaC v0.3)
- Document only the system boundary (\`ARCH-INTRO-001\`, core \`CMP-*\`) and the specific domain under active evolution (\`UC-*\`, \`TERM-*\`, \`LC-*\`, \`SB-*\`, \`FR-*\` with \`derived-from\` and closed \`v1alpha2\` schemas).
- **Zero Drive-By Rewrites**: Never mass-refactor untouched legacy modules. Apply the Strangler / Boy Scout rule via governed SDD tasks (\`TSK-*\`).
- **Characterization First**: Capture existing behavior in \`SB-*\` / \`LC-*\` scenarios (never fenced Gherkin in \`FR-*\`), run \`npx aisdlc pdac recite\`, and upgrade legacy v4 specs with \`npx aisdlc migrate\` v5.0.0 before modifying logic.
`,
    },
  ],
  'aisdlc-increment': [
    {
      filename: 'sdd-lifecycle-and-gates.md',
      content: `# SDD Increment & 12 Quality Gates Reference

## Friction Profiles & Anti-Bypass Paths
- \`patch\`: <= 2 source files, zero Anti-Bypass paths (\`spec.md\` only).
- \`minor\`: Functional increments, new/updated \`UC-*\` / \`FR-*\` (\`proposal.md\`, \`spec.md\`, \`design.md\`, \`tasks.md\`, \`handoff.yaml\`).
- \`major\`: Security enclaves (\`SEC-ENC-*\`), special-category PII (\`DPIA-*\`), schemas, migrations.
- **Anti-Bypass Paths** (never \`patch\`): \`schemas/\`, \`specs/security/\`, \`specs/privacy/\`, \`packages/security/\`, \`SEC-ENC-*\`, \`09_decisions/\`, \`migrations/\`, \`*-policy.yaml\`.

## 4-Tier Git Hierarchy & Trailers
\`task/<PARENT-ID>/<TSK-ID>-<slug>\` -> \`feat/<CHG-ID>-<slug>\` -> \`release/vX.Y.Z\` -> \`main\`
Commit trailers: \`Author-Type: agent\`, \`AI-Model: <model>\`, \`AI-Reasoning-Effort: <level>\`, \`Task-ID: TSK-XXX\`, \`Change-ID: CHG-XXX\`.

## Single-Use-Case Rule & PDaC v0.3 Alignment
Enforce \`1 UC-* = 1 CHG-*\`, \`UC -> TERM -> LC -> SB\` (\`derived-from\`, closed \`v1alpha2\` schemas, lowercase \`PRODUCT101\` filenames), \`npx aisdlc pdac recite\`, \`reports/verification-evidence.json\`, and 100% coverage of \`design.md\` & \`handoff.yaml\` in \`tasks.md\`.
`,
    },
  ],
  'aisdlc-inspector': [
    {
      filename: 'traceability-graph-legend.md',
      content: `# 360° Traceability Graph & Semantic AST Search Legend

## Node Statuses
- \`COMPLIANT\`: All upstream citations and downstream test/code links are valid and drift-free.
- \`ORPHAN\`: Missing upstream justification or downstream implementation/verification link.
- \`DRIFT\`: Upstream SHA-256 citation digest no longer matches the referenced artifact.

## Query Modes Supported by \`inspect_element\` / \`aisdlc inspect\`
- **Exact ID / Path**: \`TERM-001\`, \`LC-001\`, \`SB-001\`, \`CON-001\`, \`FR-001\`, \`CMP-CORE\`, \`TSK-001\`, \`packages/core/src/inspector/index.ts\`.
- **AST Code Symbol**: Exported function, class, type, or interface name (e.g., \`sanitizeDlpText\`, \`verifyQualityGate\`).
- **Semantic Concept Query**: Multi-word query ranked across AST symbols, file paths, and PDaC v0.3 (\`UC -> TERM -> LC -> SB\`) specification nodes (e.g., \`"dlp sanitization"\`, \`"cyclomatic ratchet"\`).

## UX Rule (Report First, Question After)
Always render the full technical report (Header, File Location, Summary, Semantic Ranking when applicable, Upstream ↗️, Downstream ↘️, Numbered Items) before prompting for the next navigation step.
`,
    },
  ],
  'aisdlc-doctor-migrate': [
    {
      filename: 'migrate-safety-and-ratchet.md',
      content: `# Doctor & Migrate Safety Reference

## Migration File Classifications
- \`UP_TO_DATE\`: Local file matches canonical SHA-256 (LF-normalized).
- \`CLEAN_UPDATE\`: Local file matches base or is missing; safely updated/created.
- \`LOCAL_OVERRIDE_PRESERVED\`: Local customization detected; preserved with exit code \`1\` unless \`--force\` is passed.
- \`CONFLICT\`: Structural corruption detected (exit code \`2\`).

## Safety Guardrails (\`aisdlc migrate\` v5.0.0)
- Mutating migrations are blocked on protected branches (\`main\`, \`master\`, \`release/*\`) with \`ERR_PROTECTED_BRANCH_MIGRATION\`.
- Backups are written to gitignored \`.backup/migration-<timestamp>-<rand>/\` with \`LC-085\` lifecycle (\`LEGACY-V4 -> BACKED-UP -> MIGRATED-V5\`), two-step lowercase \`PRODUCT101\` renames, closed \`v1alpha2\` rewrites, and automatic rollback on failure.
- Policy Ratchet blocks relaxing stricter thresholds in \`quality-policy.yaml\` / \`privacy-policy.yaml\` without \`--allow-policy-downgrade\`.
- Run \`npx aisdlc pdac recite\` and \`npx aisdlc verify pdac\` after migration to verify the \`UC -> TERM -> LC -> SB\` model.
`,
    },
  ],
  'aisdlc-release-compliance': [
    {
      filename: 'regulatory-bundles-and-semver.md',
      content: `# Release Compliance & SemVer Reference

## Regulatory Compliance & Verification Evidence Bundle
\`npx aisdlc report compliance --strict --offline\` generates \`reports/audit-evidence-bundle.json\` mapping all 12 Quality Gates to EU AI Act, ISO 42001, NIST SSDF, OSCAL, and in-toto provenance, complemented by \`reports/verification-evidence.json\` (\`pdac-verification-evidence/v1alpha1\`) and \`npx aisdlc pdac recite\`.

## Highest-Precedence SemVer Rule
When consolidating multiple increments in a single release or PR, apply **only one** version bump matching the highest friction profile:
\`major\` (Major \`X.0.0\`) > \`minor\` (Minor \`x.Y.0\`) > \`patch\` (Patch \`x.y.Z\`).
`,
    },
  ],
  'aisdlc-security-sca-triage': [
    {
      filename: 'security-and-license-gates.md',
      content: `# Security, Privacy & License Triage Reference

## Deterministic Exit Codes & PDaC v0.3 Alignment
- Exit Code \`4\`: Gate 11 (Secrets) or Gate 12 (SAST) CRITICAL/HIGH failure.
- Exit Code \`5\`: Gate 8 (Privacy/PII) CRITICAL/HIGH failure.
- Verify \`QR\`-aligned \`SEC-REQ-*\` / \`PRIV-REQ-*\` coverage via \`npx aisdlc pdac recite\` and \`reports/verification-evidence.json\`.

## SPDX License Policy Categories (\`license-policy.yaml\`)
- \`ALLOW\`: \`MIT\`, \`Apache-2.0\`, \`BSD-2-Clause\`, \`BSD-3-Clause\`, \`ISC\`, \`Unlicense\`, \`CC0-1.0\`, \`0BSD\`.
- \`REVIEW_REQUIRED\`: Weak copyleft (\`LGPL-*\`, \`MPL-2.0\`, \`EPL-2.0\`).
- \`DENY\`: Strong viral copyleft (\`GPL-*\`, \`AGPL-*\`).
- \`COMMERCIAL_APPROVAL_REQUIRED\`: \`SSPL-1.0\`, \`BSL-1.1\`.
`,
    },
  ],
  'aisdlc-bdd-gherkin': [
    {
      filename: 'gherkin-polyglot-matrix.md',
      content: `# Deterministic Polyglot Gherkin Matrix

## Supported Step Scaffolding Targets (\`--lang\`)
- \`ts\`: TypeScript (Vitest / Cucumber)
- \`py\`: Python (pytest-bdd / behave)
- \`go\`: Go (godog)
- \`rs\`: Rust (cucumber-rs)
- \`cs\`: C# / .NET (Reqnroll / SpecFlow)

## Mandatory Commands (PDaC v0.3 \`SB-*\` / \`LC-*\`)
1. Author scenarios in \`SB-*\` (\`structured-behaviour\`) / \`LC-*\` (\`domain-lifecycle\`) specs (never embed fenced Gherkin in \`FR-*\`).
2. Extract: \`npx aisdlc gherkin extract --all\` and \`npx aisdlc pdac recite\`
3. Scaffold RED steps: \`npx aisdlc gherkin scaffold <feature-file> [--lang <ts|py|go|rs|cs>] --fallback\` (optional \`--lang\`; auto-inferred when omitted)
4. Verify sync & evidence: \`npx aisdlc verify gherkin\` (or \`npx aisdlc verify gherkin --features-only\` for pre-code declarative Checkpoint 1) and emit \`reports/verification-evidence.json\` (\`pdac-verification-evidence/v1alpha1\`).
`,
    },
  ],
  'aisdlc-spot-audit': [
    {
      filename: 'polymorphic-audit-matrix.md',
      content: `# Polymorphic Element Audit & Adversarial Matrix

## Layer-to-Verifier & Owner Role Routing
| Target Element / Layer | Deterministic Pre-Checks | \`agent-auditor\` Focus (Quality / YAGNI) | \`agent-adversary\` Focus (Red Team / PoC) | Return Handoff Owner Role |
| :--- | :--- | :--- | :--- | :--- |
| **Product** (\`UC-*\`, \`TERM-*\`, \`LC-*\`, \`SB-*\`, \`CON-*\`, \`FR-*\`, \`QR-*\`, \`BR-*\`, \`JRN-*\`, \`ARCH-INTRO-*\`) | \`inspect_element\`, \`verify_schemas\`, \`verify_duplicates\`, \`verify_pdac\`, \`aisdlc pdac recite\` | Ambiguity, \`UC -> TERM -> LC -> SB\` completeness, \`derived-from\` lineage, anti-library-only MVP & CRUD completeness | Contradictory rules, unreachable states, logic traps, unhandled exception flows | \`agent-product-analyst\` (or \`agent-expert-user\`) |
| **Cybersecurity** (\`ACT-THREAT-*\`, \`ABUSE-*\`, \`SEC-REQ-*\`) | \`inspect_element\`, \`verify_schemas\`, \`verify_pdac\` | STRIDE/OWASP ASVS completeness, Zero Trust enclave binding (\`SEC-ENC-*\`) | Bypass vectors, unmitigated abuse paths, missing \`@security @mitigation\` negative BDD | \`agent-threat-modeler\` |
| **Privacy** (\`DATA-ASSET-*\`, \`PRIV-ROPA-*\`, \`PRIV-REQ-*\`) | \`inspect_element\`, \`verify_schemas\`, \`verify_privacy\` | LINDDUN / GDPR Art. 30 completeness, retention & erasure strategy, DPIA gate | PII leakage vectors in logs/LLM prompts, re-identification / linkability attacks | \`agent-privacy-officer\` |
| **Architecture** (\`CMP-*\`, \`ADR-*\`, \`ARCH-DEP-*\`, \`SEC-ENC-*\`) | \`inspect_element\`, \`verify_schemas\`, \`verify_traceability\` | Hexagonal Ports & Adapters, YAGNI, Contract-First DTOs, persistent \`CMP-OBSERVABILITY\` | SPOFs, race conditions, cascading failures, resource exhaustion, enclave boundary bypass | \`agent-system-architect\` |
| **Verification Suites** (\`tests/**\`, \`*.feature\`) | \`inspect_element\`, \`verify_testing\`, \`npx aisdlc verify gherkin\` | Deterministic Gherkin sync, Zero-Mock integration, per-interactive-element Happy/Sad/Boundary coverage | Conceptual mutation testing (proving how broken/empty production code passes tests green) | \`agent-qa-engineer\` |
| **Source Code** (\`src/**\`, \`packages/**\`) | \`inspect_element\`, \`verify_quality\`, \`verify_security\`, \`verify_privacy\`, \`verify_licenses\` | CC <= 10, Cognitive <= 15, MI >= 50, Lines <= 40, SOLID/DRY, 1:1 unit & UI tests, 4 UI states, zero fake-wiring | Boundary/injection PoC breaks (SQLi, XSS, path traversal, prompt injection), race triggers, CVSS v3.1 scoring | \`agent-developer\` |
| **CI/CD & Infra** (\`.github/workflows/**\`, \`Dockerfile*\`, \`scripts/**\`) | \`inspect_element\`, \`verify_security\`, \`verify_licenses\` | Non-invasion of \`src/\`, gate preservation, cross-workflow consistency, license compliance | Pipeline credential leakage, supply-chain/action injection, cold-start outage vectors | \`agent-devops\` |

## Finding Classifications & Guardrails
- **\`agent-auditor\` Labels**: \`[BLOCKING_DEFECT]\`, \`[SIMPLIFICATION]\`, \`[ADVISORY]\`.
- **\`agent-adversary\` Proof-of-Break**: (1) Target Entity ID & SHA-256, (2) Failure Scenario / Attack Vector, (3) Concrete PoC, (4) Expected Impact & CVSS v3.1 score.
- **Non-Invasive & Anti-Ping-Pong**: Neither auditor nor adversary edits target files directly. Conclude with a canonical Workflow Handoff (\`templates/workflow/agent-handoff.template.md\`) bounded to at most 1 remediation round.
`,
    },
  ],
};

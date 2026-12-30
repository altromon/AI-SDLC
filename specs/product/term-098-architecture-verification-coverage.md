---
id: TERM-098-ARCHITECTURE-VERIFICATION-COVERAGE
type: domain-term
title: Deterministic Architecture Verification Coverage and Component Boundary Fitness
status: draft
defined-in: BC-AI-SDLC-GOVERNANCE
---


## Definition

A deterministic governance capability within `BC-AI-SDLC-GOVERNANCE` that closes the verification gap between arc42 architecture specifications and automated tests across both `minimal` and `full` arc42 profiles through four cohesive mechanisms: (1) backward-compatible closed JSON Schemas in `schemas/architecture/` (registered in `TYPE_TO_SCHEMA_MAP`) covering all 13 arc42 artifact types (`ARCH-INTRO-*`, `CMP-*`, `ADR-*` plus the 10 remaining `full` arc42 sections) with an optional `verification[]` contract (`id`, `kind` in `fitness-function | contract-test | e2e | bdd | infra-test | performance | non-executable`, `rule`, optional `verified-by-tests`, and required non-empty `rationale` when `kind: non-executable`) and optional `architecture-boundaries` (`source-paths`, `allowed-dependencies`, `forbidden-dependencies`) on `CMP-*`; (2) a dynamic architecture coverage gate integrated into `verify testing` and `verify traceability` that inspects only instantiated documents under `architecture/`, `docs/architecture/`, and `specs/architecture/` and verifies deterministic test linkage plus execution evidence where active; (3) code-graph-backed component boundary fitness evaluation (`packages/core/src/code-graph/`) that fails closed on zero-matched `source-paths` globs, `forbidden-dependencies` imports, or imports escaping `allowed-dependencies`; and (4) synchronized `templates/architecture/*.template.md`, starter assets, and specialist agent directives (`agent-system-architect`, `agent-qa-engineer`, `agent-auditor`, `agent-adversary`).

## Distinguish From

Differs from product-requirement traceability (`BR-SPEC-TRACEABILITY-INVARIANT` for `FR-*`/`SB-*`) because it extends deterministic schema validation, executable verification linkage, and architectural dependency fitness directly to arc42 architecture documents (`minimal` and `full`). Also differs from general AST anti-vacuous test assertion auditing (deferred to `CHG-099`), which inspects test body assertions rather than architecture verification contracts and component import boundaries.

## Usage

Enforced across `schemas/architecture/`, `TYPE_TO_SCHEMA_MAP`, `packages/core/src/` (`verify schemas`, `verify testing`, `verify traceability`, and `code-graph`), `templates/architecture/*.template.md`, starter assets, and `.agent/agents/` directives within `BC-AI-SDLC-GOVERNANCE`.

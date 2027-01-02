# AI-SDLC Roadmap

This roadmap records delivered capabilities across recent releases and the project's North Star direction. Complete release notes, package changelogs, and upgrade details live in [GitHub Releases](https://github.com/altromon/AI-SDLC/releases).

---

## What is available

- **Stable (`@aisdlc/core`, `@aisdlc/cli`, `@aisdlc/mcp`)**: Published on npm and GitHub Releases from `main` via Changesets.
- **On `main`**: Integrated development work validated by all 16 deterministic Quality Gates (including Gate 15 Architecture Verification & Component Boundaries and Gate 16 Polyglot AST Anti-Vacuous Test Quality), BDD suites, and strict TypeScript checks.

---

## Recently shipped

| Stable release | Published | Delivered capabilities |
| :--- | :--- | :--- |
| **[v7.1.0](https://github.com/altromon/AI-SDLC/releases/tag/@aisdlc/cli@7.1.0)** | January 2027 | Dedicated **Quality Gate 16** (`aisdlc verify test-quality` + MCP `verify_test_quality`, 35 MCP tools): polyglot AST anti-vacuous test verifier (`ts-morph` for TS/JS + linear comment-/string-stripped scanners for Python, Go, Rust, C#, and Java) blocking tautological assertions, assertionless tests, swallowed exceptions, trivial empty tests, and SUT-decoupled test theater with strict root confinement and privacy-minimized diagnostics. |
| **[v7.0.0](https://github.com/altromon/AI-SDLC/releases/tag/@aisdlc/cli@7.0.0)** | December 2026 | Breaking major release: all 13 closed Draft 2020-12 arc42/NAF v4 schemas (`minimal` + `full`) with mandatory `verification[]` and executable `CMP-*` `architecture-boundaries`, dedicated **Quality Gate 15** (`aisdlc verify architecture` + MCP `verify_architecture`, 34 MCP tools) with fresh-disk `code-graph` boundary fitness, `B6-R2` anchored evidence anti-masking, and manual v6→v7 migration guide (`ADR-098`). |
| **[v6.3.2](https://github.com/altromon/AI-SDLC/releases/tag/@aisdlc/cli@6.3.2)** | December 2026 | Pinned root ESLint configuration with polyglot ignore boundaries (`templates/`, `bin/`, `obj/`). |
| **[v6.3.1](https://github.com/altromon/AI-SDLC/releases/tag/@aisdlc/cli@6.3.1)** | December 2026 | Windows command spawn quoting hardening and direct unit test coverage for clean-CI Gate 1. |
| **[v6.3.0](https://github.com/altromon/AI-SDLC/releases/tag/@aisdlc/cli@6.3.0)** | December 2026 | Polyglot indirect coverage verification, output token optimization for MCP/CLI tools, and unified YAML frontmatter citations. |
| **v6.0.0 — PDaC v0.3 (`v1alpha2`)** | 2026 | Deterministic Product Definition as Code (`UC -> TERM -> LC -> SB`, `CON`), SB/LC-to-Gherkin compiler, verification evidence (`reports/verification-evidence.json`), Mutation Gate 14 (`AISDLC007`), Operational Manuals (`MAN-USER`, `MAN-PROD`), and 11-stack polyglot engine. |

---

## North Star direction

AI-SDLC's ongoing roadmap focuses on:

1. **Zero-drift Product-to-Code Traceability**: Keeping `UC -> TERM -> LC -> SB -> .feature -> code -> verification-evidence.json` cryptographically verifiable with zero manual bookkeeping.
2. **Polyglot Parity across 11 Stacks**: Equal AST quality gates, BDD step scaffolding, SCA license checks, and anti-bypass coding rules across TypeScript, Python, Go, Rust, Java, Kotlin, C#, C/C++, Ruby, PHP, and Swift.
3. **MCP-First Context Efficiency**: Packing minimal, deterministic task contexts (`get_task_context`, `query_code_graph`, `search_specs`) so AI agents spend tokens on engineering rather than file scanning.
4. **Cross-IDE Agent Portability**: One canonical agent specification synced deterministically across Antigravity, Claude Code, Cursor, Windsurf, and GitHub Copilot.
5. **Automated Documentation & Compliance Publishing**: Generating static documentation sites, traceability dashboards, and regulatory evidence bundles directly from repository artifacts.

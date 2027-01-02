# AI-SDLC v7.1.0 Documentation

**AI-SDLC v7.1.0** is a deterministic, spec-driven polyglot development and governance framework (11 stacks, **PDaC v0.3**, **13 closed arc42/NAF v4 schemas**, **35 MCP tools**, **5-IDE parity**) where humans and **10 specialized AI agents** collaborate on a single, cryptographically traceable source of truth.

!!! tip "Looking for the overview landing page or interactive graph?"
    - **[Project Landing Page](../)** — High-level visual overview of the 7 pillars, 2 checkpoints, and 16 quality gates.
    - **[Live Graph Dashboard](../dashboard.html)** — Interactive traceability graph and verification dashboard.

---

## Quick Start

### 1. Initialize a project

```bash
npx @aisdlc/cli init
```

This scaffolds the AI-SDLC governance policies (`quality-policy.yaml`, `license-policy.yaml`, `privacy-policy.yaml`), IDE agent definitions (`.agent/`, `.claude/`, `.cursor/`, `.github/`), and Git guard hooks.

### 2. Run diagnostics

```bash
npx aisdlc doctor
```

Verifies your toolchain, Git hooks, security scanners, and polyglot linters across your repository.

### 3. Verify all 16 Quality Gates

```bash
npx aisdlc check --fix
npx aisdlc verify architecture
npx aisdlc verify test-quality
npx aisdlc verify all
```

---

## Choose Your Guide

| Guide | Use it when |
| :--- | :--- |
| **[User Manual](manuals/man-user-aisdlc.md)** | Adopting AI-SDLC day-to-day as an engineer, tech lead, or Product Owner |
| **[Production & Operations Manual](manuals/man-prod-aisdlc.md)** | Operating CI/CD gates, release workflows, incident response, and compliance evidence |
| **[Process & Governance](process/README.md)** | Reading the complete normative specification (`00`–`11`) for PDaC v0.3, Security, Privacy, arc42/NAF v4, SDD, and Git |
| **[Agents Reference](agents/index.md)** | Inspecting the 10 specialist agent roles, guardrails, and handoff contracts |
| **[Architecture](architecture/ARCH-INTRO-001.md)** | Exploring the framework's own arc42/NAF v4 architecture, components, and ADRs |
| **[Roadmap](roadmap.md)** | Tracking recently shipped releases and upcoming capabilities |

---

## Single Source of Truth

Every chapter in this documentation site is built directly from the canonical Markdown files in the repository (`process/`, `manuals/`, `.agent/agents/`, `architecture/`). Updates merged into `main` automatically rebuild and publish this site via GitHub Actions.

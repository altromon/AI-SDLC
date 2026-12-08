---
id: SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING
type: security-requirement
title: Fail-Closed YAML Frontmatter and Sidecar Parsing Without Anchors or Duplicate Keys
status: draft
version: 0.1.0
schema-version: '1.0'
security-domain: input-validation
mitigates-abuse-case:
  - ABUSE-083-01-YAML-ANCHOR-DUPLICATE-KEY-BYPASS
compliance-references:
  - OWASP-ASVS-V5.1
  - OWASP-ASVS-V5.5
  - OWASP-ASVS-V13.2
  - CWE-776-Improper-Restriction-of-Recursive-Entity-References
  - CWE-502-Deserialization-of-Untrusted-Data
  - CWE-1321-Prototype-Pollution
acceptance-format: gherkin
cucumber-tags:
  - '@SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING'
  - '@security'
  - '@mitigation'
  - '@automated'
  - '@regression'
  - '@yaml-parser-hardening'
supersedes: null
superseded-by: null
---

<!--
citations:
  - id: ABUSE-083-01-YAML-ANCHOR-DUPLICATE-KEY-BYPASS
    digest: sha256:e4a4c42618014993adf772ea516ea584c4680552c85af46f58c1ef6c38e9281d
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:2feaa6eec9a4f31820cbd12218e0e37f26b998238a81dd5f8d12e3f3b4f850ee
  - id: FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY
    digest: sha256:193438d9406c2ff8fc1af310aeae3dfd2d2ee83002d1b15e7511844f3d437850
  - id: FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS
    digest: sha256:9c8a1b827069736e8158270a4db05a69d7e4754bc9ee1114f877b4ce286747d0
-->

# SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING: Fail-Closed YAML Frontmatter and Sidecar Parsing Without Anchors or Duplicate Keys

## 1. Technical Control Statement
All YAML parsing of Markdown specification frontmatters, `citation-sidecar` YAML documents, `verification-evidence` manifests, and PDaC configuration files in `@aisdlc/core` MUST enforce fail-closed structural hardening:
1. **Scalar/Comment-Aware Pre-Lexer Before `yaml.load` (`CWE-776`, `CWE-502`)**: After enforcing the `<= 256 KiB` byte bound and **before** invoking `yaml.load(..., { schema: yaml.JSON_SCHEMA })`, a YAML-scalar/comment-aware pre-lexer MUST scan the raw YAML slice and reject structural `&anchor`, `*alias`, `!tag` / `!!tag`, and unquoted `<<:` merge keys with deterministic `PRODUCT001` (`error`). This blocks sub-256 KiB exponential alias bombs prior to expansion while permitting literal `&`, `*`, `!`, and `<<:` characters inside single-quoted (`'...'`) strings, double-quoted (`"..."`) strings, block scalars (`|`, `>`), and `#` comments.
2. **Duplicate-Key & Prototype-Pollution Rejection (`CWE-1389`, `CWE-1321`)**: Duplicate mapping keys at root or nested object levels (e.g., two `status`, `type`, `citations`, or `verification` entries) and prototype-polluting property names (`__proto__`, `constructor`, `prototype`) MUST be rejected fail-closed (`PRODUCT001` / `PRODUCT002`) before schema evaluation.
3. **Shared Single-Parser Helper Across All Verifiers**: The hardened frontmatter/YAML parser MUST be shared across `schemas.ts`, `pdac-graph.ts`, `traceability.ts`, `duplicates.ts`, `testing-coverage.ts`, and `progressive-friction.ts` so every verifier reads the exact same validated parse object rather than permissive `yaml.load` calls or divergent regex line splitters.

## 2. Upstream Traceability & Step 5 Self-Migration Contract
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `ABUSE-083-01-YAML-ANCHOR-DUPLICATE-KEY-BYPASS`, `UC-083-PDAC-V03-CORE`, `FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY`, `FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS`.
- **Step 5 Self-Migration to `QR`-Aligned `SEC-REQ-*`**: During Step 5 of `CHG-083`, migrate this file to `security/requirements/sec-req-083-01-safe-yaml-frontmatter-parsing.md` conforming to closed `QR`-aligned `schemas/security/security-req.schema.json` with `quality-attribute: security-input-validation`, `applies-to: [UC-083-PDAC-V03-CORE]`, `verification[].scenario-ref` referencing `SB-083-*`, YAML frontmatter `citations:`, and canonical `## Requirement` / `## Measurement` headings outside `pdac-v5-ratchet.json`.

## 3. Mitigation Criteria in Gherkin Format

```gherkin
@SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING @security @mitigation @automated @regression @yaml-parser-hardening
Feature: Fail-Closed YAML Frontmatter and Sidecar Parsing Without Anchors or Duplicate Keys
  As a Security Officer
  I want a shared scalar-aware pre-lexer and JSON_SCHEMA YAML parser to reject structural anchors, aliases, tags, merge keys, and duplicate keys before expansion
  So that sub-256 KiB alias bombs and cross-verifier parser differentials cannot DoS or bypass PDaC validation

  @nominal
  Scenario: Anchor-free YAML with literal "&", "*", and "!" inside quoted strings, block scalars, and comments parses identically across verifiers
    Given a Markdown artifact within 256 KiB whose frontmatter includes "'R&D *v1* !ok'", a "|" block scalar, and a "#" comment
    When the shared hardened parser runs across "schemas.ts", "pdac-graph.ts", "traceability.ts", "duplicates.ts", "testing-coverage.ts", and "progressive-friction.ts"
    Then pre-lexing and "yaml.JSON_SCHEMA" parsing succeed with 0 "PRODUCT001" or "PRODUCT002" diagnostics
    And every verifier observes the identical prototype-safe frontmatter object

  @boundary
  Scenario Outline: Structural YAML anchors, aliases, tags, merge keys, and duplicate keys are rejected before yaml.load expansion
    Given an untrusted specification or sidecar containing "<hostile_yaml_construct>"
    When "aisdlc verify pdac" evaluates the workspace
    Then the pre-lexer or parser rejects the document before alias expansion with error code "<expected_code>"

    Examples:
      | hostile_yaml_construct                                                 | expected_code |
      | sub-256 KiB recursive "&a" and "*a" billion-laughs payload             | PRODUCT001    |
      | unquoted YAML merge key "<<:" inheriting properties into frontmatter   | PRODUCT001    |
      | duplicate "status" key declaring "draft" then "retired" in frontmatter | PRODUCT001    |
      | nested duplicate "digest" key inside a citations array item            | PRODUCT001    |
      | structural "!custom" or "!!js/function" tag or "__proto__" property    | PRODUCT001    |

  @invalid
  Scenario: Malformed unclosed YAML frontmatter or oversized payload fails closed with non-zero exit status
    Given a Markdown file with truncated YAML frontmatter or a frontmatter block exceeding 256 KiB
    When "aisdlc verify pdac --json" executes
    Then deterministic diagnostic "PRODUCT001" is emitted for the offending POSIX-relative file path
    And the CLI exits with status code "1"
```

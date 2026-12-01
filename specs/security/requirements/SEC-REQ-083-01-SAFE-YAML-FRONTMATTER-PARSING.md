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
    digest: sha256:4e2001cf2aaa76b02ec8e1e72270cc8f55fe3aa70cf4c184f952a537cc263dad
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:8fdcfa4ebd3fe18b3ecd6c9a5fd6287d6e68e660d48417705e66df3a3709e1c0
  - id: FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY
    digest: sha256:3217620bcd71a3e36db23649450c4bb93e30ab56b8cebaf6acc9feae6031068a
  - id: FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS
    digest: sha256:119420e6340c13bb07a3c54f4896ef3d0391e4d6e5b314b53f346907d7e7f799
-->

# SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING: Fail-Closed YAML Frontmatter and Sidecar Parsing Without Anchors or Duplicate Keys

## 1. Technical Control Statement
All YAML parsing of Markdown specification frontmatters, `citation-sidecar` YAML documents, `verification-evidence` manifests, and PDaC configuration files in `@aisdlc/core` MUST enforce fail-closed structural hardening:
1. **Forbidden YAML Anchors, Aliases, Merge Keys, and Custom Tags (`CWE-776`, `CWE-502`)**: The parser MUST execute strictly under safe JSON-compatible schema rules (`JSON_SCHEMA` / safe AST inspection with zero custom `!` / `!!` tag constructors) and immediately emit deterministic `PRODUCT001` (`error`) whenever an input contains YAML anchors (`&name`), aliases (`*name`), or merge keys (`<<`), preventing billion-laughs expansion and unsafe deserialization.
2. **Duplicate-Key & Prototype-Pollution Rejection (`CWE-1389`, `CWE-1321`)**: Duplicate mapping keys at root or nested object levels (e.g., two `status`, `type`, `citations`, or `verification` entries) and dangerous property names (`__proto__`, `constructor`, `prototype`) MUST be rejected with `PRODUCT001` / `PRODUCT002` before schema evaluation.
3. **Single-Parser Canonical AST Extraction**: Artifact `id`, `type`, relationships, and `citations` MUST be extracted from the same validated YAML parse tree rather than divergent line-splitting regular expressions, eliminating parser-differential schema shadowing, with bounded frontmatter byte size (`<= 256 KiB`) to prevent memory exhaustion.

## 2. Upstream Traceability & Step 5 Self-Migration Contract
- **Upstream Citations (LF SHA-256)**:
  - `ABUSE-083-01-YAML-ANCHOR-DUPLICATE-KEY-BYPASS`: `sha256:623a17c301cdd5014a932dc34266f281a638ca383dcedab45f713be8250681ba`
  - `UC-083-PDAC-V03-CORE`: `sha256:8fdcfa4ebd3fe18b3ecd6c9a5fd6287d6e68e660d48417705e66df3a3709e1c0`
  - `FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY`: `sha256:3217620bcd71a3e36db23649450c4bb93e30ab56b8cebaf6acc9feae6031068a`
  - `FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS`: `sha256:119420e6340c13bb07a3c54f4896ef3d0391e4d6e5b314b53f346907d7e7f799`
- **Step 5 Self-Migration to `QR`-Aligned `SEC-REQ-*`**: During Step 5 of `CHG-083`, migrate this file to `security/requirements/sec-req-083-01-safe-yaml-frontmatter-parsing.md` conforming to closed `QR`-aligned `schemas/security/security-req.schema.json` with `quality-attribute: security-input-validation`, `applies-to: [UC-083-PDAC-V03-CORE]`, `verification[].scenario-ref` referencing `SB-083-*`, YAML frontmatter `citations:`, and canonical `## Requirement` / `## Measurement` headings outside `pdac-v5-ratchet.json`.

## 3. Mitigation Criteria in Gherkin Format

```gherkin
@SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING @security @mitigation @automated @regression @yaml-parser-hardening
Feature: Fail-Closed YAML Frontmatter and Sidecar Parsing Without Anchors or Duplicate Keys
  As a Security Officer
  I want PDaC frontmatter and sidecar YAML parsers to reject anchors, aliases, merge keys, custom tags, and duplicate keys deterministically
  So that adversaries cannot cause billion-laughs denial of service or shadow closed-schema validation via parser differentials

  @nominal
  Scenario: Compliant anchor-free YAML frontmatter parses deterministically into a prototype-safe object
    Given a Markdown artifact whose frontmatter contains unique scalar, array, and object keys within the 256 KiB bound
    When the PDaC YAML frontmatter parser and Ajv2020 closed-schema validator inspect the artifact
    Then parsing succeeds with 0 "PRODUCT001" or "PRODUCT002" diagnostics
    And schema validation and PDaC graph indexing observe the exact same parsed object structure

  @boundary
  Scenario Outline: Hostile YAML constructs at root and nested levels are rejected before expansion or schema bypass
    Given an untrusted specification or sidecar containing "<hostile_yaml_construct>"
    When "aisdlc verify pdac" evaluates the workspace
    Then the parser aborts evaluation of that document with error code "<expected_code>"
    And memory consumption remains bounded without executing alias expansion or custom tags

    Examples:
      | hostile_yaml_construct                                                 | expected_code |
      | YAML anchor "&base" and recursive alias "*base" inside verification    | PRODUCT001    |
      | YAML merge key "<<" inheriting properties into a closed frontmatter    | PRODUCT001    |
      | duplicate "status" key declaring "draft" then "retired" in frontmatter | PRODUCT001    |
      | nested duplicate "digest" key inside a citations array item            | PRODUCT001    |
      | custom tag "!!js/function" or "__proto__" mapping property             | PRODUCT001    |

  @invalid
  Scenario: Malformed unclosed YAML frontmatter or oversized payload fails closed with non-zero exit status
    Given a Markdown file with truncated YAML frontmatter or a frontmatter block exceeding 256 KiB
    When "aisdlc verify pdac --json" executes
    Then deterministic diagnostic "PRODUCT001" is emitted for the offending POSIX-relative file path
    And the CLI exits with status code "1"
```

# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/security/requirements/SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING.md
# ID Requerimiento: SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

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

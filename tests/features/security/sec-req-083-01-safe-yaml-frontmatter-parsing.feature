# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/security/requirements/sec-req-083-01-safe-yaml-frontmatter-parsing.md
# ID Requerimiento: SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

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

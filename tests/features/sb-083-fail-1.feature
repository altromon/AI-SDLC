# language: en
# Source: specs/product/sb-083-fail-1.md
@SB-083-FAIL-1 @automated @regression @UC-083-PDAC-V03-CORE
Feature: Reject Invalid YAML or Closed Schema Violation
  Scenario: Reject Invalid YAML or Closed Schema Violation
    Given a product artifact with YAML anchors, duplicate keys, or closed-schema violations
    When the PDaC v0.3 validation engine evaluates the artifact
    Then PRODUCT001-PRODUCT009 diagnostics are emitted with exit code 1

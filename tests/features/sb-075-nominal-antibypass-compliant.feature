# language: en
# Source: specs/product/sb-075-nominal-antibypass-compliant.md
@SB-075-NOMINAL-ANTIBYPASS-COMPLIANT @automated @regression @UC-075-POLYGLOT-CODING-RULES-ANTIBYPASS @BR-SPEC-TRACEABILITY-INVARIANT
Feature: Compliant polyglot strict rules and non-protected patch pass verify friction
  Scenario: Compliant polyglot strict rules and non-protected patch pass verify friction
    Given a repository with active strict coding rules across supported stacks in VALID_CODING_RULE_STACKS
    And symlinks or excluded directories in POLYGLOT_EXCLUDED_DIR_SET and a patch touching only non-protected files
    When aisdlc verify friction executes collectCodingRulesBypassViolations and progressive friction checks
    Then walkFiles skips symlinks and excluded directories without errors
    And zero [CODING-RULES-BYPASS] or [ANTI-PATCH-BYPASS] violations are emitted and verification passes as COMPLIANT

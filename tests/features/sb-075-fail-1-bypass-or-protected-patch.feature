# language: en
# Source: specs/product/sb-075-fail-1-bypass-or-protected-patch.md
@SB-075-FAIL-1-BYPASS-OR-PROTECTED-PATCH @automated @regression @UC-075-POLYGLOT-CODING-RULES-ANTIBYPASS @BR-SPEC-TRACEABILITY-INVARIANT
Feature: Block weakened polyglot rules or patch edits on protected paths
  Scenario: Block weakened polyglot rules or patch edits on protected paths
    Given a weakened compiler or linter config in any supported stack, a symlinked rule file, or a patch modifying specs/privacy/, packages/security/, privacy-policy.yaml, or PROTECTED_CODING_RULES_FILES
    When aisdlc verify friction executes
    Then collectCodingRulesBypassViolations emits [CODING-RULES-BYPASS] or verifyProgressiveFriction emits [ANTI-PATCH-BYPASS]
    And aisdlc verify friction fails as BLOCKED

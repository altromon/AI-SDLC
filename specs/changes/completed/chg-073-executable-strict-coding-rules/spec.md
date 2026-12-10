---
id: SPEC-CHG-073-EXECUTABLE-STRICT-CODING-RULES
type: delivery-spec
change-id: CHG-073-EXECUTABLE-STRICT-CODING-RULES
profile: minor
acceptance-format: gherkin
cucumber-tags:
  - "@CHG-073-EXECUTABLE-STRICT-CODING-RULES"
  - "@automated"
citations:
  - id: UC-073-EXECUTABLE-STRICT-CODING-RULES
    digest: sha256:acffcead0f8ab36b56f0e8c53288adf7bb8eae75dcf05770b3f92ec0868ced0a
  - id: FR-073-EXECUTABLE-STRICT-CODING-RULES-001
    digest: sha256:e1fdb773526b43923d872c31aaf106f284b0929388bd15daee51dbb2b2ba423c
pdac-scope: cited
---

# Delivery Specification: CHG-073-EXECUTABLE-STRICT-CODING-RULES

## 1. Functional Behavior Scenarios (BDD Gherkin)

```gherkin
@CHG-073-EXECUTABLE-STRICT-CODING-RULES @functional @automated
Feature: Executable Strict Coding Rules Per Stack
  As an AI-SDLC framework user or verifier
  I want coding-rules templates, stack detection, and bypass checks to match each stack and build tool
  So that native linters and compilers succeed without schema errors, missing plugins, or false positives

  @nominal
  Scenario: Stack-specific strict coding rules deploy cleanly for Python, JS, TS, Angular, Maven, Go v2, and C
    Given repositories representing "python" ("pyproject.toml"), "javascript" ("package.json"), "typescript" ("tsconfig.json"), "angular" ("angular.json"), "java" Maven ("pom.xml"), "go" ("go.mod"), and "c" ("CMakeLists.txt" with "src/main.c")
    When "detectProjectStacks" and "getCodingRulesFilesForStacks" run for each repository
    Then "python" (including alias "py") deploys standalone "ruff.toml" and "mypy.ini" with strict typing, no "Any", and no test exclusions
    And "javascript" deploys native flat "eslint.config.mjs" without "typescript-eslint" or "tsconfig.strict.json"
    And "typescript" deploys "tsconfig.strict.json" without "angularCompilerOptions", while "angular" includes "angularCompilerOptions"
    And "GO_GOLANGCI_YML" declares "version: \"2\"" for golangci-lint v2
    And the AI-SDLC monorepo connects "tsconfig.strict.json" and "typescript-eslint" so "eslint" and "tsc" pass

  @boundary
  Scenario Outline: Conditional build-system and tree-level C vs C++ detection avoid false positives
    Given a repository with "<layout>"
    When "detectProjectStacks" and "collectCodingRulesBypassViolations" run on the repository root
    Then detected stacks include "<expected_stack>"
    And "<required_file>" is enforced while "<excluded_file>" is not required

    Examples:
      | layout                                  | expected_stack | required_file                    | excluded_file                               |
      | pom.xml only                            | java           | config/pmd/aisdlc-ruleset.xml    | gradle/init.d/aisdlc-strict.init.gradle.kts |
      | CMakeLists.txt at root and src/main.c   | c              | cmake/AisdlcStrictCompiler.cmake | cpp-only-classification                     |
      | Makefile at root and src/main.c         | c              | .clang-tidy                      | cmake/AisdlcStrictCompiler.cmake            |
      | pyproject.toml with alias py            | python         | mypy.ini                         | tsconfig.strict.json                        |

  @invalid
  Scenario: Missing Python strict configs or weakened Maven pom.xml configuration fails verification
    Given a Python repository with "src/app.py" missing "ruff.toml" and "mypy.ini"
    When "collectCodingRulesBypassViolations" runs on the repository root
    Then it reports "[CODING-RULES-MISSING]" for "ruff.toml" and "mypy.ini"
```

---

## 2. Cybersecurity and Mitigation Scenarios (Abuse Scenarios)

```gherkin
@CHG-073-EXECUTABLE-STRICT-CODING-RULES @security @mitigation
Feature: Security Mitigation for CHG-073-EXECUTABLE-STRICT-CODING-RULES
  Scenario: Tampering with or bypassing strict coding rules via protected file edits or compiler weakening
    Given an AI agent attempting to modify protected strict rule files such as "ruff.toml", "mypy.ini", or weaken "pom.xml" compiler flags
    When "isProtectedCodingRulesFile" and "collectCodingRulesBypassViolations" evaluate the target repository
    Then "ruff.toml" and "mypy.ini" are recognized as protected coding rules files and weakening overrides are reported as violations
```

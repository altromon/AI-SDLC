---
id: SPEC-CHG-092-DOCTOR-ASYNC-PROBE-AND-DUPLICATES-BACKUP
type: delivery-spec
change-id: CHG-092-DOCTOR-ASYNC-PROBE-AND-DUPLICATES-BACKUP
profile: patch
pdac-scope: cited
acceptance-format: gherkin
cucumber-tags:
  - "@CHG-092-DOCTOR-ASYNC-PROBE-AND-DUPLICATES-BACKUP"
  - "@patch"
  - "@automated"
citations:
  - id: UC-052-CLI-DOCTOR
    digest: sha256:08bf3bc3a1a7acf91395a607353830e6a7dda2795bb7f742d631bf382249b282
    comment: Citación de use-case (Diagnóstico determinista de entorno, herramientas y estado del repositorio (aisdlc doctor))
verification:
  method: automated-test
  command: pnpm test
---

# Delivery Specification (Fast Patch): CHG-092-DOCTOR-ASYNC-PROBE-AND-DUPLICATES-BACKUP

## 1. Patch Scope and Justification
Fix doctor async probe timeout and duplicates backup exclusion

## 2. Acceptance and Correction Criteria (BDD Gherkin)

```gherkin
@CHG-092-DOCTOR-ASYNC-PROBE-AND-DUPLICATES-BACKUP @patch @automated
Feature: Patch CHG-092-DOCTOR-ASYNC-PROBE-AND-DUPLICATES-BACKUP - Fix doctor async probe timeout and duplicates backup exclusion
  Scenario: Defect fix verification
    Given the system exhibits the defect identified in "Fix doctor async probe timeout and duplicates backup exclusion"
    When the patch fix is applied
    Then the anomalous behavior is resolved and verification passes
```

## 3. Automated Verification
- **Command**: `pnpm test`
- **Criteria**: All unit and regression tests must pass.

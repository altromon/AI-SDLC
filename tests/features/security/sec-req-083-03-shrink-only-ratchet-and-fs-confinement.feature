# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/security/requirements/SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT.md
# ID Requerimiento: SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT @security @mitigation @automated @regression @ratchet-fs-confinement
Feature: Immutable Shrink-Only v5 Ratchet Enforcement and Repository-Root Filesystem Confinement
  As a Security Officer
  I want pdac-v5-ratchet.json locked to a shrink-only legacy subset and mutating migrate/recite paths jailed inside repoRoot
  So that rogue agents cannot exempt new unverified specs from quality gates or overwrite host files via path traversal or symlinks

  @nominal
  Scenario: Valid legacy ratchet pruning and confined in-repo migration succeed without escaping repoRoot
    Given "pdac-v5-ratchet.json" contains only a shrinking subset of the frozen pre-CHG-083 legacy IDs for "AISDLC004" and "AISDLC008"
    And all specification paths under "product/", "security/", and "privacy/" resolve inside canonical "repoRoot"
    When "aisdlc migrate" and "aisdlc verify all" execute on a non-protected working branch
    Then case-safe "<id.toLowerCase()>.md" renames and timestamped backups remain strictly inside "repoRoot"
    And global verification passes with zero "*-083-*" artifacts exempted in "pdac-v5-ratchet.json"

  @boundary
  Scenario Outline: Ratchet privilege-escalation mutations and filesystem escape vectors are blocked closed
    Given an adversarial input "<attack_vector>"
    When "<target_command>" runs
    Then execution fails closed with "<rejection_outcome>" and modifies zero out-of-root files

    Examples:
      | attack_vector                                                               | target_command     | rejection_outcome                                      |
      | appending "UC-083-PDAC-V03-CORE" or "SEC-REQ-083-01" to pdac-v5-ratchet.json | aisdlc verify all  | ratchet expansion violation blocks gate with exit 1    |
      | adding an exemption key for "PRODUCT002" or "AISDLC001" in ratchet JSON     | aisdlc verify all  | closed ratchet schema violation blocks gate with exit 1|
      | passing "../../etc/passwd" or sibling "/repo-evil/spec.md" to recite target | aisdlc pdac recite | path traversal rejected outside canonical repoRoot     |
      | symlink inside "specs/product/" pointing to ".git/hooks/pre-commit"         | aisdlc migrate     | symlink escape rejected via realpathSync confinement   |
      | frontmatter id "../../evil" encountered during lowercase filename rename    | aisdlc migrate     | invalid identifier rejected before any fs.rename call  |

  @invalid
  Scenario: Corrupted or tampered pdac-v5-ratchet.json fails closed rather than disabling AISDLC004 or AISDLC008
    Given "pdac-v5-ratchet.json" contains malformed JSON, non-string IDs, or re-introduces a pruned legacy ID
    When "aisdlc verify pdac" evaluates the repository
    Then the verifier rejects the tampered ratchet file and exits with non-zero status "1"

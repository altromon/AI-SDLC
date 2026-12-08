# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/security/requirements/sec-req-083-03-shrink-only-ratchet-and-fs-confinement.md
# ID Requerimiento: SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT @security @mitigation @automated @regression @ratchet-fs-confinement
Feature: Immutable Shrink-Only v5 Ratchet Enforcement and Repository-Root Filesystem Confinement
  As a Security Officer
  I want pdac-v5-ratchet.json governed by an immutable ReadonlySet, Git-base subset check, and Gate 10 friction guard with ancestor-aware fs-jail confinement
  So that rogue agents cannot expand or re-inflate the ratchet or escape into out-of-root or ".git/" paths via symlinks or NTFS junctions

  @nominal
  Scenario: Monotonic legacy ratchet pruning and ancestor-confined migration succeed without touching ".git/" or escaping repoRoot
    Given "pdac-v5-ratchet.json" is a strict subset of both the compiled legacy "ReadonlySet" and the Git base revision for "AISDLC004" and "AISDLC008"
    And all ancestor and leaf specification paths under "product/", "security/", and "privacy/" resolve inside "realRoot" outside ".git/"
    When "aisdlc migrate" and "aisdlc verify all" execute on a non-protected working branch
    Then case-safe "<id.toLowerCase()>.md" renames and backups remain strictly inside "realRoot" and outside ".git/"
    And global verification passes with zero "*-083-*" artifacts exempted in "pdac-v5-ratchet.json"

  @boundary
  Scenario Outline: Ratchet privilege-escalation mutations, ancestor symlink/junction escapes, and ".git/" targets fail closed
    Given an adversarial input "<attack_vector>"
    When "<target_command>" runs
    Then execution fails closed with "<rejection_outcome>" and modifies zero unauthorized files

    Examples:
      | attack_vector                                                               | target_command     | rejection_outcome                                      |
      | appending "UC-083-PDAC-V03-CORE" or "SEC-REQ-083-01" outside ReadonlySet    | aisdlc verify all  | compiled ReadonlySet violation blocks gate with exit 1 |
      | re-adding a legacy UC-* ID that was already pruned in Git base revision     | aisdlc verify all  | E_curr subset-of E_base check blocks gate with exit 1  |
      | unapproved modification to protected "pdac-v5-ratchet.json"                 | aisdlc verify friction | Gate 10 PROTECTED_BYPASS_PATTERNS flags violation  |
      | ancestor directory symlink or Windows NTFS junction escaping repoRoot       | aisdlc migrate     | ancestor realpathSync walk aborts before leaf write    |
      | direct path or symlink resolving inside ".git/hooks/pre-commit"             | aisdlc pdac recite | explicit post-realpath ".git/" denylist aborts write   |
      | frontmatter id "../../evil" encountered during lowercase filename rename    | aisdlc migrate     | invalid identifier rejected before any fs.rename call  |

  @invalid
  Scenario: Corrupted or schema-violating pdac-v5-ratchet.json fails closed rather than disabling AISDLC004 or AISDLC008
    Given "pdac-v5-ratchet.json" contains malformed JSON, non-string IDs, or an unauthorized "PRODUCT002" exemption key
    When "aisdlc verify pdac" evaluates the repository
    Then the verifier rejects the tampered ratchet file and exits with non-zero status "1"

# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/security/requirements/SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD.md
# ID Requerimiento: SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD @security @mitigation @automated @regression @cryptographic-recite-guard
Feature: Full-Byte RFC 0038 SHA-256 Integrity, Anti-Silent-Recite Isolation, and Protected-Branch Guard
  As a Security Officer
  I want full-file raw-LF SHA-256 digests enforced without section stripping and refreshed exclusively via branch-guarded "aisdlc pdac recite"
  So that rogue agents cannot hide specification edits inside stripped sections or silently erase drift via "aisdlc check --fix"

  @nominal
  Scenario: Explicit aisdlc pdac recite on a working branch re-pins exact raw-LF SHA-256 digests auditably
    Given a working branch "feat/CHG-083-pdac-v03-core" with a legitimate edit to an upstream specification
    When the operator executes "aisdlc pdac recite"
    Then recorded downstream citation pins update to the exact full-file raw-LF "sha256:<64-lowercase-hex>" digest
    And "aisdlc verify pdac" reports 0 stale citations across Windows CRLF and POSIX LF checkouts

  @boundary
  Scenario Outline: Tampering vectors across trailing sections, routine auto-fix, and protected branches are caught deterministically
    Given a repository state exhibiting "<tampering_vector>"
    When "<invoked_command>" executes
    Then the security control enforces "<mitigation_result>"

    Examples:
      | tampering_vector                                                          | invoked_command      | mitigation_result                                                    |
      | stealth text appended under a "## Revision History" section               | aisdlc verify pdac   | raw-LF SHA-256 changes and flags stale citation drift (PRODUCT061)   |
      | stale downstream citation pin present before routine pre-flight auto-fix  | aisdlc check --fix   | citation pin on disk remains unchanged and drift stays visible       |
      | mutating recite invoked while HEAD is on "main" or "release/v5.0.0"       | aisdlc pdac recite   | command aborts with exit code 1 and writes 0 bytes to disk           |
      | recite invoked with "--dry-run" on a protected branch                     | aisdlc pdac recite   | previews candidate digest updates read-only without mutating files   |

  @invalid
  Scenario: Forged, truncated, uppercase, or non-SHA256 digest strings are rejected by citation verification
    Given a specification whose citation digest is "md5:d41d8cd98f00b204e9800998ecf8427e" or uppercase 64-hex
    When "aisdlc verify pdac" validates citation integrity
    Then validation fails with a deterministic schema or citation error and exit status "1"

# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/product/FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE.md
# ID Requerimiento: FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE @automated @regression
Feature: RFC 0038 Raw LF Byte SHA-256 Digest Unification and Explicit Recite Command
  As a release or CI engineer
  I want SHA-256 digests computed over raw LF-normalized bytes and refreshed exclusively via "aisdlc pdac recite"
  So that Windows/Linux checkouts produce identical hashes and "aisdlc check --fix" never masks upstream specification drift

  @nominal
  Scenario: Raw LF byte digest produces identical sha256 pins across pdac-graph and bdd-runner and refreshes via aisdlc pdac recite
    Given an upstream artifact modified legitimately on a working branch
    When the operator runs "aisdlc pdac recite"
    Then downstream citation digests are updated to the exact "sha256:<64-lowercase-hex>" over raw LF-normalized bytes
    And subsequent "aisdlc verify pdac" reports 0 stale or invalid digests

  @boundary
  Scenario Outline: Line-ending and byte-sequence edge cases normalize identically under RFC 0038
    Given file bytes containing "<byte_sequence>"
    When "contentDigestBytes" computes the digest in "pdac-graph.ts" and "bdd-runner.ts"
    Then the resulting "sha256:<64-hex>" matches "<expected_equivalence>"

    Examples:
      | byte_sequence                                             | expected_equivalence                                              |
      | Windows CRLF (0x0D 0x0A) line endings                     | byte-for-byte identical to POSIX LF (0x0A) file digest            |
      | lone carriage return CR (0x0D) without LF                 | normalized to LF (0x0A) with identical digest                     |
      | UTF-8 BOM prefix or trailing Revision History prose       | preserved verbatim in raw bytes without silent section stripping  |
      | non-UTF8 raw byte sequence (0xFF 0xFE) with CRLF          | normalized in latin1 byte space without U+FFFD replacement        |

  @invalid
  Scenario: Running aisdlc check --fix does not silently overwrite stale citation digests and recite refuses protected branches
    Given a consumer specification carrying a stale "sha256:<64-hex>" pin after an upstream edit
    When "aisdlc check --fix" executes on a working branch or "aisdlc pdac recite" is invoked on "main"
    Then "aisdlc check --fix" leaves the stale citation pin unchanged on disk
    And "aisdlc pdac recite" on "main" exits non-zero without modifying any file

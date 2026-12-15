# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/security/requirements/sec-req-087-02-safe-polyglot-report-parsing-and-per-engine-ratchet.md
# ID Requerimiento: SEC-REQ-087-02-SAFE-POLYGLOT-REPORT-PARSING-AND-PER-ENGINE-RATCHET
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@SEC-REQ-087-02-SAFE-POLYGLOT-REPORT-PARSING-AND-PER-ENGINE-RATCHET @security @mitigation @automated @regression
Feature: XXE-Free PITest XML Parsing, Prototype-Safe JSON Normalizers, and Finite Per-Engine Baseline Validation
  As an AI-SDLC security engineer
  I want PITest XML parsing, polyglot JSON normalizers, and per-engine baseline persistence in gate AISDLC007 to reject XXE, entity expansion, prototype pollution, and non-finite scores fail-closed
  So that crafted reports cannot read host files, exhaust runner resources, pollute prototypes, or bypass the per-engine ratchet

  @security @mitigation
  Scenario Outline: PITest mutations.xml containing DOCTYPE, XXE, Billion Laughs, or malformed XML is rejected fail-closed
    Given a PITest report "mutations.xml" containing "<xml_attack_payload>"
    When "@aisdlc/core" normalizes the "pitest" report during "REPORT-NORMALIZING"
    Then gate "AISDLC007" transitions to "GATE-BLOCKED" with a diagnostic naming "pitest"
    And no external entity is resolved and no entity expansion occurs

    Examples:
      | xml_attack_payload                                                                                     |
      | <!DOCTYPE foo [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><mutations><mutation status="&xxe;"/></mutations> |
      | <!DOCTYPE lolz [<!ENTITY lol "lol"><!ENTITY lol2 "&lol;&lol;">]><mutations/>                           |
      | <mutations><mutation detected="true" status="KILLED"                                                   |

  @security @mitigation
  Scenario Outline: Polyglot JSON normalizers and per-engine baseline reject prototype pollution keys and non-finite scores fail-closed
    Given a "<engine>" report or "quality-baseline.json" containing "<malicious_json_payload>"
    When "@aisdlc/core" normalizes and evaluates gate "AISDLC007" with "ratchet_mode: true"
    Then gate "AISDLC007" transitions to "GATE-BLOCKED" with a non-zero exit code
    And "Object.prototype" remains unpolluted and "quality-baseline.json" is not overwritten

    Examples:
      | engine        | malicious_json_payload                                                       |
      | stryker-net   | {"__proto__":{"polluted":true},"files":{}}                                   |
      | mutmut        | {"killed":-5,"survived":10,"timeout":0}                                      |
      | cargo-mutants | {"outcomes":[{"summary":"CaughtMutant"}],"__proto__":{"polluted":true}}      |
      | gremlins      | {"__proto__":{"polluted":true},"files":[{"mutations":[{"status":"KILLED"}]}]} |
      | pitest        | baseline mutation.engines.__proto__ or NaN/Infinity score outside [0, 100]   |

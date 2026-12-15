---
id: SEC-REQ-087-02-SAFE-POLYGLOT-REPORT-PARSING-AND-PER-ENGINE-RATCHET
type: security-requirement
title: XXE-Free PITest XML Parsing, Prototype-Safe JSON Normalizers, and Finite Per-Engine Baseline Validation
status: draft
version: 0.1.0
schema-version: '1.0'
security-domain: input-validation
mitigates-abuse-case:
  - ABUSE-087-02-POLYGLOT-REPORT-XXE-DOS-AND-RATCHET-POLLUTION
compliance-references:
  - OWASP-ASVS-V5.1
  - OWASP-ASVS-V5.5
  - CWE-20-Improper-Input-Validation
  - CWE-611-XML-External-Entity
  - CWE-776-XML-Entity-Expansion
  - CWE-1321-Prototype-Pollution
acceptance-format: gherkin
cucumber-tags:
  - '@SEC-REQ-087-02-SAFE-POLYGLOT-REPORT-PARSING-AND-PER-ENGINE-RATCHET'
  - '@security'
  - '@mitigation'
  - '@automated'
  - '@regression'
  - '@polyglot-mutation-report-hardening'
supersedes: null
superseded-by: null
quality-attribute: security
applies-to:
  - UC-087-POLYGLOT-MUTATION-ENGINES
  - LC-087-POLYGLOT-MUTATION-ENGINE-LIFECYCLE
verification:
  - scenario-ref: SB-087-NOMINAL-ENGINE-REPORT-NORMALIZATION
  - scenario-ref: SB-087-NOMINAL-MULTI-ENGINE-PER-ENGINE-RATCHET
  - scenario-ref: SB-087-FAIL-1-PER-ENGINE-REGRESSION
  - scenario-ref: SB-087-FAIL-3-MALFORMED-ENGINE-REPORT
uses-terms:
  - TERM-087-MUTATION-ENGINE
  - TERM-087-PER-ENGINE-MUTATION-BASELINE
  - TERM-086-MUTATION-SCORE-BASELINE
---

<!--
citations:
  - id: ABUSE-087-02-POLYGLOT-REPORT-XXE-DOS-AND-RATCHET-POLLUTION
    digest: sha256:dd85e3e6fcfe6b8d3c8008f43529c1fb15a26be041be642341da199c97c87ec4
  - id: UC-087-POLYGLOT-MUTATION-ENGINES
    digest: sha256:1d6d5101fbc4f6d661dcb83f7ab78d474f0ccf5cefbb7077319f5ca9e827c53f
  - id: FR-087-01-ENGINE-REPORT-NORMALIZERS-AND-PER-ENGINE-RATCHET
    digest: sha256:5dafbe4810837d13320a29cd734d5d758e5cccd023a796f508f57a47d6fc8532
  - id: SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT
    digest: sha256:b3001368dfebad4147fe18e23fff5777d71be2bede5a7b0ceeb161192637b5a0
-->

# SEC-REQ-087-02-SAFE-POLYGLOT-REPORT-PARSING-AND-PER-ENGINE-RATCHET: XXE-Free PITest XML Parsing, Prototype-Safe JSON Normalizers, and Finite Per-Engine Baseline Validation

## 1. Technical Control Statement
All polyglot report normalizers and per-engine `quality-baseline.json` (`mutation.engines.<engine>`) read/write paths in `@aisdlc/core` MUST enforce strict XML hardening, prototype-pollution defense, and finite numeric validation:
1. **XXE-Free, Entity-Free, Bounded PITest `mutations.xml` Parsing (`CWE-611`, `CWE-776`)**:
   - The PITest XML normalizer MUST explicitly reject any XML document containing `<!DOCTYPE`, `<!ENTITY`, `SYSTEM`, or `PUBLIC` DTD/entity declarations prior to or during parsing, MUST NEVER resolve external entities or expand custom XML entities (preventing XXE and Billion Laughs DoS), and MUST enforce bounded input size and flat `<mutations><mutation ...>` structural validation.
   - Any malformed, truncated, or structurally unrecognized PITest XML report MUST fail closed (`REPORT-NORMALIZING -> GATE-BLOCKED`) with a diagnostic naming `pitest` and the report path.
2. **Prototype-Pollution Defense in Polyglot JSON Normalizers and `mutation.engines.<engine>` (`CWE-1321`)**:
   - All JSON normalizers (`stryker-js`, `stryker-net`, `mutmut`, `cargo-mutants`, `gremlins`) and `quality-baseline.json` readers/writers MUST reject or ignore `__proto__`, `constructor`, and `prototype` keys using safe plain-object traversal (`Object.hasOwn` / `Object.create(null)` or explicit key checks).
   - Keys under `mutation.engines` MUST additionally be validated against the closed six-engine `TERM-087-MUTATION-ENGINE` allowlist when evaluating or persisting baselines so crafted keys cannot pollute `Object.prototype` or corrupt sibling engine entries or AST violation records.
3. **Strict Finite Non-Negative Count and `[0, 100]` Score Validation (`CWE-20`)**:
   - Every normalized `MutationReportSummary` and every loaded `TERM-087-PER-ENGINE-MUTATION-BASELINE` MUST validate that all mutant counters (`killed`, `survived`, `timeout`, `noCoverage`, `compileError`, `ignored`, `total`) are finite non-negative integers and that the mutation score is a finite number within `[0, 100]` (`typeof score === 'number' && Number.isFinite(score) && score >= 0 && score <= 100`).
   - Any `NaN`, `Infinity`, `-Infinity`, negative count, or out-of-range score in any engine report or baseline entry MUST fail closed (`REPORT-NORMALIZING -> GATE-BLOCKED` or `EVALUATING -> GATE-BLOCKED`) and MUST never pass `ratchet_mode: true` or overwrite `quality-baseline.json`.

## 2. Upstream Traceability
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `ABUSE-087-02-POLYGLOT-REPORT-XXE-DOS-AND-RATCHET-POLLUTION`, `UC-087-POLYGLOT-MUTATION-ENGINES`, `FR-087-01-ENGINE-REPORT-NORMALIZERS-AND-PER-ENGINE-RATCHET`, `SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT`.

## 3. Mitigation Criteria in Gherkin Format

```gherkin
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
```

---
id: FR-087-02-ENGINE-SELECTION-EXECUTION-AND-DOCTOR
type: functional-requirement
title: Mutation Engine Auto-Detection, --engine Override, Shell-Free Execution, and Doctor Availability Report
status: draft
derived-from:
  - UC-087-POLYGLOT-MUTATION-ENGINES
  - BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT
verification:
  - scenario-ref: SB-087-NOMINAL-ENGINE-OVERRIDE
  - scenario-ref: SB-087-NOMINAL-MULTI-ENGINE-PER-ENGINE-RATCHET
  - scenario-ref: SB-087-FAIL-2-MISSING-ENGINE-TOOL
uses-terms:
  - TERM-087-MUTATION-ENGINE
---


## Requirement

1. **Engine Selection (`aisdlc verify mutation`)**:
   - `@aisdlc/cli` MUST accept `--engine <stryker-js|stryker-net|pitest|mutmut|cargo-mutants|gremlins>`; when supplied, only that engine is evaluated and auto-detection is bypassed, and any other value MUST be rejected with a non-zero exit code listing the supported ids.
   - Without `--engine`, `@aisdlc/core` MUST auto-detect the workspace stacks (TypeScript/JavaScript, C#/.NET, Java/Kotlin, Python, Rust, Go) and evaluate every engine whose stack is detected.
   - When `--engine` is combined with `--report <path>`, the report MUST be normalized with that engine's normalizer without executing the tool.
2. **Engine Execution (`--run`)**:
   - With `--run`, each selected engine tool MUST be executed without a shell and confined to the workspace, consistent with `SEC-REQ-086-01`.
   - When a selected engine tool is not installed or not resolvable, `AISDLC007` MUST block with a diagnostic naming the engine tool and an installation remediation, never skipping the engine.
3. **Doctor Availability (`aisdlc doctor`)**:
   - `aisdlc doctor` MUST report, for each detected stack, whether its mutation engine tool is available, with the same remediation when it is missing.
4. **Reporting**:
   - Text and `--json` output of `aisdlc verify mutation` MUST list each evaluated engine with its score, baseline, and verdict.

## Rationale

Auto-detection makes polyglot enforcement the default, the explicit override supports targeted local and CI runs, and fail-closed tool resolution plus `aisdlc doctor` visibility prevent a missing tool from turning the gate into a false pass.

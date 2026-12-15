---
id: ABUSE-087-01-POLYGLOT-RUNNER-INJECTION-AND-PATH-ESCAPE
type: abuse-case
title: Polyglot Mutation Runner Command/Argument Injection, PATH Hijacking, and Stack-Root Path Traversal
status: draft
version: 0.1.0
schema-version: '1.0'
primary-threat-actor: ACT-THREAT-ROGUE-AGENT
targets-use-case: UC-087-POLYGLOT-MUTATION-ENGINES
stride-category: elevation-of-privilege
mitigated-by:
  - SEC-REQ-087-01-SAFE-POLYGLOT-RUNNER-EXECUTION-AND-CONFINEMENT
asvs-controls:
  - V5.1 Input Validation
  - V5.3 Output Encoding and Injection Prevention
  - V12.3 File Execution and Path Traversal Prevention
supersedes: null
superseded-by: null
---

<!--
citations:
  - id: UC-087-POLYGLOT-MUTATION-ENGINES
    digest: sha256:1d6d5101fbc4f6d661dcb83f7ab78d474f0ccf5cefbb7077319f5ca9e827c53f
  - id: BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT
    digest: sha256:a1932f7703c3eda0ee3cd2a1166b99818b998d9692bda4479eca26b9f37e4e9a
  - id: LC-087-POLYGLOT-MUTATION-ENGINE-LIFECYCLE
    digest: sha256:7e6d958cfb1bb6b42b50cdfb6a0d0840b4cdf82f85aa4bf7e1afc3c93b68746b
  - id: FR-087-02-ENGINE-SELECTION-EXECUTION-AND-DOCTOR
    digest: sha256:9c94b73ed50648a6ea537940fa81146e6c573c601f3f858e5602652b86cd2119
  - id: SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT
    digest: sha256:b3001368dfebad4147fe18e23fff5777d71be2bede5a7b0ceeb161192637b5a0
-->

# ABUSE-087-01-POLYGLOT-RUNNER-INJECTION-AND-PATH-ESCAPE: Polyglot Mutation Runner Command/Argument Injection, PATH Hijacking, and Stack-Root Path Traversal

## 1. Attack Vector and Exploitation Mechanics
An adversary (`ACT-THREAT-ROGUE-AGENT`), compromised pull request, or untrusted CI workflow extends the Stryker-only threat surface of `SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT` across the five additional polyglot mutation engines (`stryker-net`, `pitest`, `mutmut`, `cargo-mutants`, `gremlins`) invoked by `aisdlc verify mutation --run` and probed by `aisdlc doctor`:
1. **Binary/PATH Hijacking and Shell/Argument Injection across Polyglot Runners (`CWE-78`, `CWE-426`)**:
   - Supplying an arbitrary `--engine` value containing shell metacharacters, path separators, or unknown executable names (e.g., `--engine "mutmut; id"`, `--engine "./evil-bin"`) when the orchestrator resolves or executes `dotnet`, `mvn`/`gradle`, `mutmut`, `cargo`, or `gremlins`.
   - Planting a malicious wrapper executable or script (`mvn`, `mvnw`, `gradlew`, `dotnet`, `mutmut`, `cargo`, `gremlins`, or `.cmd`/`.bat` shims on Windows) inside the repository working directory or an untrusted relative directory so that shell-based execution (`shell: true` / `execSync`) or unguarded working-directory search-path lookup executes attacker-controlled binaries instead of the legitimate host toolchain.
   - Interpolating untrusted CLI flags, report paths, or `--mutate` patterns into command strings or unvalidated argument lists passed to polyglot runners (e.g., Maven `-D` properties, `dotnet stryker --config-file`, `cargo mutants --output`, `mutmut run --paths-to-mutate`, `gremlins unleash`).
2. **Path Traversal, Symlink/Junction Escape, and `.git/` Access on Per-Engine Report Paths and Auto-Detected Stack Roots (`CWE-22`, `CWE-59`)**:
   - Planting symbolic links or Windows NTFS junctions at auto-detected stack roots (e.g., `pom.xml`, `build.gradle`, `Cargo.toml`, `go.mod`, `pyproject.toml`, `*.csproj` subdirectories) or default per-engine report locations (`target/pit-reports/mutations.xml`, `StrykerOutput/.../mutation-report.json`, `mutants.out/outcomes.json`, `mutmut` output paths) that resolve outside `repoRoot` or into `.git/`.
   - Passing a crafted `--report <path>` combined with `--engine <id>` containing `..` segments or symlinks to read sensitive host files or traverse outside the confined repository workspace during `ENGINE-RESOLUTION` and `REPORT-NORMALIZING`.

## 2. Attack Preconditions
- `aisdlc verify mutation --run`, `aisdlc verify mutation --engine <id> --report <path>`, or `aisdlc doctor` runs in a polyglot workspace containing untrusted files, symlinks, or CLI arguments.
- Polyglot runner dispatch does not enforce a closed engine ID allowlist, spawns binaries via a shell (`shell: true`), resolves relative working-directory shims without confinement, or reads auto-detected stack roots / per-engine report paths without canonical `isSafeWithinRoot` / `realpathSync` verification.

## 3. Potential Impact
- Arbitrary OS command execution on developer workstations or CI runners with access to build secrets, signing keys, and repository tokens.
- Unauthorized file reads outside `repoRoot` or unauthorized traversal into `.git/` metadata and hooks via symlinked stack roots or per-engine report paths.
- Compromise of `aisdlc doctor` availability checks if probing executes untrusted workspace binaries.

## 4. Upstream Cryptographic Traceability
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `UC-087-POLYGLOT-MUTATION-ENGINES`, `BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT`, `LC-087-POLYGLOT-MUTATION-ENGINE-LIFECYCLE`, `FR-087-02-ENGINE-SELECTION-EXECUTION-AND-DOCTOR`, `SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT`.

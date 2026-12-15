---
id: SPEC-CHG-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS
type: delivery-spec
change-id: CHG-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS
profile: minor
acceptance-format: gherkin
cucumber-tags:
  - "@CHG-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS"
  - "@automated"
citations:
  - id: UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS
    digest: sha256:df73b8cb3feb48c0c929be0a8f2f4f1d5343c408e33ea38ac676e0f91f59df95
  - id: FR-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS-001
    digest: sha256:1e185d436cd2cc21f9b4a7c42d81f04d6f7682efd2e18d1adc22620afd296847
pdac-scope: cited
---

# Delivery Specification: CHG-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS

* **Architectural Scope:** `CMP-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS` (`CMP-CORE`, Security Enclave: `SEC-ENC-DMZ`)
* **Alignment Notes:**
  - `scanWithNativeFs` (`packages/core/src/verifiers/sca/scanner.ts`) enforces `maxDepth = 3`, skips symlinks and artifact directories (`node_modules`, `.git`, `dist`, `target`, `bin`, `obj`, `.venv`, `venv`), and emits raw `ScannedDependency` entries (`pkg:nuget/`, `pkg:maven/`, `pkg:pypi/` PURLs with `path` pointing to the discovered manifest/lockfile); `scanDependencies` (`verify licenses`) invokes `resolveLicense(dep, rootDir)`, and `resolvePythonLicenseDetailed` (`license-python.ts`) checks `path.dirname(dep.path)` (if inside `rootDir`) in addition to `rootDir` for `.venv`/`venv` `site-packages` so nested Python projects resolve local metadata offline.
  - `ToolchainHealthCheck` (`packages/core/src/doctor/toolchain-check.ts`) uses `detectProjectStacks(rootDir)` and `SafeProcessRunnerAdapter` (`ALLOWED_TOOLS`) to probe stack binaries without failing on missing `pnpm` when `pnpm-lock.yaml` is absent.

## 1. Functional Behavior Scenarios (BDD Gherkin)

```gherkin
@CHG-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS @functional @automated
Feature: Recursive Multi-Ecosystem SCA Scanning and Stack-Aware Doctor Toolchains
  As a developer or AI agent using AI-SDLC
  I want verify licenses to recursively scan nested multi-ecosystem manifests and aisdlc doctor to probe detected stack toolchains
  So that polyglot repositories get accurate SCA license checks and relevant toolchain diagnostics

  @nominal
  Scenario: Recursive native SCA scan extracts .NET, Gradle, and Python dependencies and doctor checks detected stack toolchains
    Given a polyglot repository containing nested ".NET" ("*.csproj", "Directory.Packages.props", "packages.lock.json"), "Gradle" ("build.gradle.kts", "gradle.lockfile"), and "Python" ("requirements.txt") manifests within depth 3
    When "scanWithNativeFs" and "scanDependencies" run on the repository root and "ToolchainHealthCheck.inspect" runs on the repository
    Then "scanWithNativeFs" emits raw "pkg:nuget/", "pkg:maven/", and "pkg:pypi/" dependencies with "path" pointing to the discovered manifest/lockfile and "scanDependencies" resolves their licenses via "resolveLicense" (including nested ".venv"/"venv" "site-packages")
    And "ToolchainHealthCheck.inspect" probes the native binaries for the stacks returned by "detectProjectStacks"

  @boundary
  Scenario Outline: Traversal depth bounds, artifact exclusions, symlinks, and conditional pnpm checks are enforced
    Given a repository state with "<condition>"
    When "<operation>" executes on the repository
    Then the outcome satisfies "<expected_behavior>"

    Examples:
      | condition                                                    | operation                    | expected_behavior                                                      |
      | manifests placed at depth 3 and depth 4                      | scanWithNativeFs             | depth 3 manifests are scanned and depth 4 manifests are skipped        |
      | manifests inside node_modules, .git, target, bin, obj, .venv | scanWithNativeFs             | artifact directory manifests and symlinks are skipped                  |
      | repository without pnpm-lock.yaml and without pnpm in PATH   | ToolchainHealthCheck.inspect | pnpm is not flagged as ERR_TOOLCHAIN_PNPM_MISSING                      |

  @invalid
  Scenario: Malformed manifests or missing detected stack binaries degrade gracefully with structured diagnostics
    Given a repository with a malformed manifest or a detected stack whose native binary is missing from PATH
    When "scanWithNativeFs" and "ToolchainHealthCheck.inspect" run
    Then "scanWithNativeFs" completes without throwing on malformed manifests
    And "ToolchainHealthCheck.inspect" reports a structured "fail" finding with remediation for the missing binary
```

---

## 2. Cybersecurity and Mitigation Scenarios (Abuse Scenarios)

```gherkin
@CHG-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS @security @mitigation
Feature: Security Mitigation for CHG-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS
  Scenario: Symlink traversal and unauthorized binary execution are blocked during SCA scan and Doctor probes
    Given a repository containing a symlinked directory pointing outside rootDir and detected native stacks
    When "scanWithNativeFs" traverses the directory tree and "ToolchainHealthCheck.inspect" probes stack binaries via "SafeProcessRunnerAdapter"
    Then symlinks are skipped without escaping rootDir or entering infinite loops
    And only allowlisted stack executables are invoked with "shell: false" and sanitized environment
```

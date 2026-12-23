---
id: DSG-CHG-096-POLYGLOT-INDIRECT-COVERAGE
type: spec-design
change-id: CHG-096-POLYGLOT-INDIRECT-COVERAGE
title: "Technical Design: Polyglot Indirect Line Coverage and Visibility-Aware Gate 1"
version: "1.0.0"
schema-version: "1.0"
handoff: "HOF-CHG-096-POLYGLOT-INDIRECT-COVERAGE"
architecture-component: "CMP-096-POLYGLOT-INDIRECT-COVERAGE"
enclave: "SEC-ENC-DMZ"
status: draft
pdac-scope: cited
contracts:
  - component: "CMP-096-POLYGLOT-INDIRECT-COVERAGE"
    interface: "PolyglotCoveredLinesNormalizer"
    methods:
      - "mergeCoveredLines"
      - "parseJacocoCoveredLines"
      - "parseGoCoverProfileLines"
      - "findDotNetTestResultsCobertura"
      - "readCoveredLinesByFile"
  - component: "CMP-096-POLYGLOT-INDIRECT-COVERAGE"
    interface: "PolyglotFunctionVisibilityExtractor"
    methods:
      - "resolveTsFunctionVisibility"
      - "classifyPolyglotVisibility"
      - "extractFunctionsTypeScriptAst"
      - "extractFunctionsPythonAst"
      - "extractFunctionsPolyglot"
  - component: "CMP-096-POLYGLOT-INDIRECT-COVERAGE"
    interface: "VisibilityAwareQualityGate"
    methods:
      - "applyTestEnforcement"
      - "isIndirectCoverageAllowed"
      - "isFunctionCoveredByLines"
      - "auditUnitTestsPerFunction"
citations:
  - id: UC-096-POLYGLOT-INDIRECT-COVERAGE-GATE
    digest: sha256:458317eb16840d3ab5efe39bce7e6af15800988068a4b1033a75eeced13c1a7d
    comment: Primary use case.
  - id: FR-096-POLYGLOT-INDIRECT-COVERAGE-AND-VISIBILITY-001
    digest: sha256:d3df8346a2e4cb1d440b52e73c1cf858b074c97c71d8766bbf0c02c02530beb1
    comment: Functional requirements (cited by ID).
  - id: SB-096-NOMINAL-POLYGLOT-INDIRECT-COVERAGE
    digest: sha256:b15d4a39fab93f4178437f6fb61ea6285cc7b6f1ece6ccc180e608a6e3aab893
    comment: Nominal behaviour contract.
  - id: SB-096-FAIL-1-PUBLIC-METHOD-OR-MISSING-COVERAGE
    digest: sha256:292bfc270f623ce4be4f9a04b330d47a1d926c8308d8b343d5ccf8e2bda95045
    comment: Fail-closed rejection contract.
  - id: CMP-096-POLYGLOT-INDIRECT-COVERAGE
    digest: sha256:1ff32fde687fb6556eb54a581a62249c54f980337b139cf0e5e0e7aed3524e6f
    comment: Implementing architecture component.
---

# Technical Design: CHG-096-POLYGLOT-INDIRECT-COVERAGE

## 1. Architectural Mapping & Target Files
Maps to `CMP-096-POLYGLOT-INDIRECT-COVERAGE` (child of `CMP-CORE`, enclave `SEC-ENC-DMZ`), satisfying `FR-096-POLYGLOT-INDIRECT-COVERAGE-AND-VISIBILITY-001` (`SB-096-NOMINAL-POLYGLOT-INDIRECT-COVERAGE`, `SB-096-FAIL-1-PUBLIC-METHOD-OR-MISSING-COVERAGE`).

| Module | Target File | Responsibility |
| :--- | :--- | :--- |
| Domain Types | `packages/core/src/types/index.ts` | Add `FunctionVisibility`, `IndirectCoverageScope`, `FunctionMetrics.endLine`, `FunctionMetrics.visibility`, `QualityPolicy.indirect_coverage_scope`. |
| Coverage Normalizer | `packages/core/src/verifiers/coverage-normalizer.ts` | JaCoCo XML & Go coverprofile line parsers, recursive `.NET` `TestResults` discovery, multi-report map merging. |
| TS/JS AST Analyzer | `packages/core/src/verifiers/ast/typescript-ast.ts` | Exact `endLine` via `node.getEndLineNumber()` and `resolveTsFunctionVisibility`. |
| Python AST Analyzer | `packages/core/src/verifiers/ast/python-ast.ts` | Emit exact `endLine` (`end_lineno`) and `_`-prefix visibility (`public` / `non-public`). |
| Polyglot Scanner | `packages/core/src/verifiers/ast/polyglot-scanner.ts` | Exact `endLine` tracking and `classifyPolyglotVisibility` across C#, Java, Kotlin, Go, Rust, Python, C/C++. |
| Quality Gate Engine | `packages/core/src/verifiers/quality-gate.ts` | `indirect_coverage_scope` parsing/defaulting, exact `[startLine, endLine]` matching (remove `+ 4`), visibility-aware `auditUnitTestsPerFunction`. |

**Surgical Scope Note**: `packages/core/src/migrate/policy-ratchet.ts`, `packages/core/src/init/index.ts`, and `quality-policy.yaml` require **no changes**; omitting `thresholds.test_enforcement.indirect_coverage_scope` defaults cleanly to `'non-public'` in `createDefaultQualityPolicy()`.

```mermaid
sequenceDiagram
    participant Gate as verifyQualityGate
    participant AST as AST / Polyglot Scanners
    participant Cov as coverage-normalizer.ts
    Gate->>AST: extractFunctions(content, file)
    AST-->>Gate: FunctionMetrics[] (line, endLine, visibility)
    alt indirect_coverage_scope != 'none'
        Gate->>Cov: readCoveredLinesByFile(rootDir, excludePatterns)
        Cov->>Cov: merge(LCOV, Cobertura + recursive TestResults, JaCoCo, Go)
        Cov-->>Gate: Map<normPath, Set<lineNo>> | null
    end
    loop each AnalysisResult r
        Gate->>Gate: isIndirectCoverageAllowed(r, scope) && isFunctionCoveredByLines(r, coveredLines)
        alt allowed and covered within [r.line, r.endLine]
            Gate-->>Gate: PASS (indirectly covered)
        else check direct unit-test reference
            Gate->>Gate: isFunctionReferencedInPreSanitizedFiles(fnName, preSanitized)
        end
    end
```

## 2. Contracts & Modular Helper Decomposition (Contract-Only)
Every new or modified function MUST adhere strictly to `CC <= 10`, `Cog <= 15`, `LOC <= 40`, and `MI >= 50`.

### 2.1 Core Types (`packages/core/src/types/index.ts`)
- `export type FunctionVisibility = 'public' | 'non-public';`
- `export type IndirectCoverageScope = 'non-public' | 'all' | 'none';`
- `FunctionMetrics`: add optional `endLine?: number;` and `visibility?: FunctionVisibility;` (`AnalysisResult` inherits both via `extends FunctionMetrics`).
- `QualityPolicy`: add optional `indirect_coverage_scope?: IndirectCoverageScope;` (default `'non-public'`).

### 2.2 Polyglot Covered-Lines Normalizer (`packages/core/src/verifiers/coverage-normalizer.ts`)
- `mergeCoveredLines(target: Map<string, Set<number>>, source: Map<string, Set<number>>): void`:
  - Unions every `(file, lineNo)` from `source` into `target` via `addCoveredLine`.
- `collectJacocoSourcefileLines(pkgName: string, pkgBody: string, map: Map<string, Set<number>>): void`:
  - Iterates `<sourcefile\b[^>]*\bname="([^"]+)"[^>]*>([\s\S]*?)<\/sourcefile>`, extracts `<line\b[^>]*\/?>`, reads numeric `nr` and `ci` via `readXmlAttr`, and records `nr` when `ci > 0` under `normalizeCovPath(pkgName ? `${pkgName}/${sourcefile}` : sourcefile)`.
- `parseJacocoCoveredLines(xml: string): Map<string, Set<number>>`:
  - Iterates `<package\b[^>]*\bname="([^"]*)"[^>]*>([\s\S]*?)<\/package>` and delegates each package body to `collectJacocoSourcefileLines`.
- `parseGoCoverLineRange(raw: string): { file: string; startLine: number; endLine: number; count: number } | null`:
  - Matches `^(.+):(\d+)\.\d+,(\d+)\.\d+\s+\d+\s+(\d+)$` on trimmed non-header lines and returns parsed integers (`null` if malformed or `startLine > endLine`).
- `parseGoCoverProfileLines(raw: string): Map<string, Set<number>>`:
  - Verifies a `mode:` header exists; for each line parsed by `parseGoCoverLineRange` with `count > 0`, adds all integer lines `ln` in `[startLine..endLine]` inclusive under `normalizeCovPath(file)`.
- `walkTestResultsCobertura(dir: string, rootDir: string, realRoot: string, excludes: readonly string[], out: string[]): void`:
  - Recursively traverses `dir` in `canonicalSort` order, skipping symlinks escaping `realRoot` (`isSafeWithinRoot`) and any directory matching `excludes` (default: `node_modules`, `.git`, `bin`, `obj`, `dist`, `target`, `.pytest_cache`, `__pycache__`). When inside a `TestResults` ancestor directory, collects any `coverage.cobertura.xml` file as a normalized POSIX relative path.
- `findDotNetTestResultsCobertura(rootDir: string, excludePatterns?: readonly string[]): string[]`:
  - Resolves `realRoot = safeRealpath(rootDir)` and delegates to `walkTestResultsCobertura`, returning canonically sorted relative paths for all `**/TestResults/**/coverage.cobertura.xml` files.
- `mergeCandidateCoveredLines(rootDir: string, candidates: readonly string[], parser: (raw: string) => Map<string, Set<number>>, target: Map<string, Set<number>>): void`:
  - Reads each existing candidate under `rootDir` (swallowing unreadable-file errors) and merges non-empty parsed results into `target` via `mergeCoveredLines`.
- `readCoveredLinesByFile(rootDir: string, excludePatterns?: readonly string[]): Map<string, Set<number>> | null`:
  - Creates a single `merged = new Map<string, Set<number>>()`, calls `mergeCandidateCoveredLines` for all LCOV, Cobertura (including `findDotNetTestResultsCobertura(rootDir, excludePatterns)`), JaCoCo (`JACOCO_CANDIDATES`), and Go (`GO_CANDIDATES`) candidates, and returns `merged.size > 0 ? merged : null`.

### 2.3 Exact `[startLine, endLine]` & Visibility Extractors
- **TypeScript / JavaScript (`packages/core/src/verifiers/ast/typescript-ast.ts`)**:
  - `resolveTsMemberVisibility(node: Node): FunctionVisibility`: returns `'non-public'` for `MethodDeclaration` / `GetAccessorDeclaration` / `SetAccessorDeclaration` having `PrivateKeyword`, `ProtectedKeyword`, or `#`-prefixed private identifier name; otherwise `'public'`.
  - `isExportedTsVariable(node: Node): boolean`: walks `node.getParent()` (`VariableDeclaration` -> `VariableDeclarationList` -> `VariableStatement`) and checks `isExported()`.
  - `resolveTsFunctionVisibility(node: Node): FunctionVisibility`:
    - `MethodDeclaration` / `GetAccessorDeclaration` / `SetAccessorDeclaration` -> `resolveTsMemberVisibility(node)`.
    - `FunctionDeclaration` -> `node.isExported() || node.isDefaultExport() ? 'public' : 'non-public'`.
    - `ArrowFunction` / `FunctionExpression` -> `isExportedTsVariable(node) ? 'public' : 'non-public'`.
    - `ConstructorDeclaration` -> `'public'`.
    - All other / nested helpers -> `'non-public'`.
  - `buildNodeMetrics(node: Node, filePath: string)`: sets `line = node.getStartLineNumber()`, `endLine = node.getEndLineNumber()`, and `visibility = resolveTsFunctionVisibility(node)`.
- **Python Native AST (`packages/core/src/verifiers/ast/python-ast.ts`)**:
  - Emits `"endLine": end` (`getattr(node, 'end_lineno', start + len(node.body))`) and `"visibility": "non-public" if node.name.startswith("_") else "public"`.
- **Polyglot Scanner (`packages/core/src/verifiers/ast/polyglot-scanner.ts`)**:
  - `RawFunctionBlock`: add `endLine: number;` (0-based) and `visibility: FunctionVisibility;`.
  - `classifyJvmOrDotNetVisibility(header: string, ext: string): FunctionVisibility`:
    - If `/\b(private|protected|internal)\b/.test(header)` -> `'non-public'`.
    - If `/\bpublic\b/.test(header)` -> `'public'`.
    - Kotlin (`.kt`) defaults to `'public'` when no visibility modifier is present; C# (`.cs`) and Java (`.java`) default to `'non-public'` (private / package-private).
  - `classifyPolyglotVisibility(header: string, name: string, ext: string): FunctionVisibility`:
    - `.py`: `name.startsWith('_') ? 'non-public' : 'public'`.
    - `.go`: `/^[A-Z]/.test(name) ? 'public' : 'non-public'`.
    - `.rs`: `/\bpub\s+(?:(?:async|unsafe|const)\s+)*fn\b/.test(header) ? 'public' : 'non-public'` (`pub(crate)` / `pub(super)` / bare `fn` -> `'non-public'`).
    - `.cs` / `.java` / `.kt`: delegates to `classifyJvmOrDotNetVisibility(header, ext)`.
    - `.c` / `.cpp` / `.cc` / `.cxx` / `.hpp`: `/\bstatic\b/.test(header) ? 'non-public' : 'public'`.
  - Track exact `header` and `endLine` in `BraceScanState` (`lineIndex` on closing brace) and Python block flusher (last non-empty line index of `fnLines`), propagating `endLine: b.endLine + 1` and `visibility: b.visibility` into `calculatePolyglotMetrics`.

### 2.4 Visibility-Aware Gate 1 Engine (`packages/core/src/verifiers/quality-gate.ts`)
- `VALID_INDIRECT_COVERAGE_SCOPES: readonly IndirectCoverageScope[] = ['non-public', 'all', 'none']`.
- `createDefaultQualityPolicy()`: sets `indirect_coverage_scope: 'non-public'`.
- `applyTestEnforcement(policy: QualityPolicy, raw: unknown)`:
  - When `enf.indirect_coverage_scope !== undefined`, validates membership in `VALID_INDIRECT_COVERAGE_SCOPES`; on invalid value throws `[AI-SDLC Fail-Closed] Invalid thresholds.test_enforcement.indirect_coverage_scope: expected 'non-public' | 'all' | 'none'`.
- `isIndirectCoverageAllowed(r: AnalysisResult, scope: IndirectCoverageScope): boolean`:
  - `'none'` -> `false`; `'all'` -> `true`; `'non-public'` -> `r.visibility === 'non-public'`.
- `isFunctionCoveredByLines(r: AnalysisResult, coveredLines: Map<string, Set<number>> | null): boolean`:
  - Resolves exact inclusive end line: `const endLine = r.endLine ?? (r.line + Math.max(1, r.loc) - 1);` (removes `+ 4` overflow).
  - Returns `true` iff any integer `ln` in `[r.line, endLine]` is present in `lines`.
- `auditUnitTestsPerFunction(results: AnalysisResult[], rootDir: string, testPatterns?: readonly string[], indirectCoverageScope: IndirectCoverageScope = 'non-public', excludePatterns?: readonly string[]): UntestedFunctionItem[]`:
  - Loads `coveredLines = indirectCoverageScope === 'none' ? null : readCoveredLinesByFile(rootDir, excludePatterns)`.
  - For each function `r`, skips direct unit-test reference check only if `isIndirectCoverageAllowed(r, indirectCoverageScope) && isFunctionCoveredByLines(r, coveredLines)`.
- `evaluateFullQualityGate`: forwards `policy.indirect_coverage_scope ?? 'non-public'` and `policy.exclude_patterns` to `auditUnitTestsPerFunction`.

## 3. Security & Error-Handling Invariants
- **Workspace Confinement**: Recursive `.NET` `TestResults` discovery MUST enforce `isSafeWithinRoot(fullPath, realRoot)` and skip excluded directories (`node_modules`, `.git`, `bin`, `obj`, etc.) before reading any file.
- **Fail-Closed Policy Parsing**: Invalid `indirect_coverage_scope` values throw a deterministic `[AI-SDLC Fail-Closed]` error instead of silently permitting `'all'`.
- **Fail-Closed Visibility Default**: Under `indirect_coverage_scope: 'non-public'`, if `r.visibility` is `undefined`, `isIndirectCoverageAllowed` returns `false` (requires direct unit-test reference).
- **Deterministic Ordering**: All directory traversals use `canonicalSort`, and multi-report union into `Set<number>` is commutative and idempotent.

## 4. License Policy Compliance (`license-policy.yaml`)
- Zero new external dependencies introduced.

## 5. Revision History

| Version | Date | Author | Description | Reference |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-23 | agent-system-architect | Contract-first technical design and helper decomposition | CHG-096-POLYGLOT-INDIRECT-COVERAGE |

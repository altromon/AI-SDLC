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
      - "scanXmlBlocks"
      - "parseJacocoCoveredLines"
      - "parseGoCoverLineRange"
      - "parseGoCoverProfileLines"
      - "findDotNetTestResultsCobertura"
      - "readCoveredLinesByFile"
  - component: "CMP-096-POLYGLOT-INDIRECT-COVERAGE"
    interface: "PolyglotFunctionVisibilityExtractor"
    methods:
      - "resolveTsFunctionVisibility"
      - "extractModifierPrefix"
      - "classifyPolyglotVisibility"
      - "extractFunctionsTypeScriptAst"
      - "extractFunctionsPythonAst"
      - "extractFunctionsPolyglot"
  - component: "CMP-096-POLYGLOT-INDIRECT-COVERAGE"
    interface: "VisibilityAwareQualityGate"
    methods:
      - "applyIndirectCoverageScope"
      - "applyTestEnforcement"
      - "isIndirectCoverageAllowed"
      - "isFunctionCoveredByLines"
      - "isFunctionSatisfiedByTests"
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
- Constants: `MAX_GO_COVER_SPAN = 50_000` (hard span cap preventing memory/CPU DoS on crafted coverprofiles) and `MAX_WALK_DEPTH = 20` (recursive traversal depth cap).
- `mergeCoveredLines(target: Map<string, Set<number>>, source: Map<string, Set<number>>): void`:
  - Unions every `(file, lineNo)` from `source` into `target` via `addCoveredLine`.
- `readXmlStringAttr(tag: string, attrName: string): string | undefined`:
  - Reads string XML attributes supporting both double (`"..."`) and single (`'...'`) quotes without backtracking quantifiers.
- `scanXmlBlocks(xml: string, tagName: string): Array<{ openTag: string; body: string }>`:
  - Linear `indexOf`-based tag scanner (zero `[\s\S]*?` backtracking regexes) that locates `<tagName ...>`, immediately skips self-closing tags (`openTag.endsWith('/>')`) so empty `<package .../>` or `<sourcefile .../>` elements never swallow subsequent blocks, and slices up to the matching `</tagName>`.
- `collectJacocoSourcefileLines(pkgName: string, pkgBody: string, map: Map<string, Set<number>>): void`:
  - Uses `scanXmlBlocks(pkgBody, 'sourcefile')`, reads `name` via `readXmlStringAttr`, scans `<line ...>` tags linearly, reads numeric `nr` and `ci` via `readXmlAttr`, and records `nr` when `ci > 0` under `normalizeCovPath(pkgName ? `${pkgName}/${sourcefile}` : sourcefile)`.
- `parseJacocoCoveredLines(xml: string): Map<string, Set<number>>`:
  - Uses `scanXmlBlocks(xml, 'package')`, reads `name` via `readXmlStringAttr`, and delegates each non-self-closing package body to `collectJacocoSourcefileLines`.
- `parseGoCoverLineRange(raw: string): { file: string; startLine: number; endLine: number; count: number } | null`:
  - Uses linear whitespace splitting (`trimmed.split(/\s+/)`) instead of backtracking regexes: requires `parts.length >= 3`, splits `parts[0]` on the last `:` into `file` and `rangeSpec`, splits `rangeSpec` on `,` into `startSpec`/`endSpec`, parses `startLine`, `endLine`, and `count`, and rejects any entry where `!Number.isSafeInteger(startLine) || !Number.isSafeInteger(endLine) || startLine < 1 || startLine > endLine || (endLine - startLine) > MAX_GO_COVER_SPAN`.
- `parseGoCoverProfileLines(raw: string): Map<string, Set<number>>`:
  - Verifies a `mode:` header exists; for each line parsed by `parseGoCoverLineRange` with `count > 0`, adds all integer lines `ln` in `[startLine..endLine]` inclusive under `normalizeCovPath(file)`.
- `walkTestResultsCobertura(dir: string, rootDir: string, realRoot: string, excludes: readonly string[], out: string[], depth = 0): void`:
  - Enforces `depth <= MAX_WALK_DEPTH`, traverses `dir` in `canonicalSort` order, validates `isSafeWithinRoot(fullPath, realRoot)` on every entry, skips excluded directories (default: `node_modules`, `.git`, `bin`, `obj`, `dist`, `target`, `.pytest_cache`, `__pycache__`), and safely ignores non-directory `TestResults` regular files. When inside a `TestResults` ancestor directory, collects any regular `coverage.cobertura.xml` file as a normalized POSIX relative path.
- `findDotNetTestResultsCobertura(rootDir: string, excludePatterns?: readonly string[]): string[]`:
  - Returns `[]` safely when `!fs.existsSync(rootDir)` or `safeRealpath(rootDir)` is `null`; otherwise delegates to `walkTestResultsCobertura`, returning canonically sorted relative paths for all `**/TestResults/**/coverage.cobertura.xml` files.
- `mergeCandidateCoveredLines(rootDir: string, realRoot: string, candidates: readonly string[], parser: (raw: string) => Map<string, Set<number>>, target: Map<string, Set<number>>): void`:
  - For each candidate under `rootDir`, enforces `isSafeWithinRoot(full, realRoot)` before reading (blocking symlink escapes on static candidates as well as recursive results), swallows unreadable-file errors, and merges non-empty parsed results into `target` via `mergeCoveredLines`.
- `readCoveredLinesByFile(rootDir: string, excludePatterns?: readonly string[]): Map<string, Set<number>> | null`:
  - Resolves `realRoot = safeRealpath(rootDir)`; returns `null` if unavailable. Creates a single `merged = new Map<string, Set<number>>()`, calls `mergeCandidateCoveredLines` for all LCOV, Cobertura (including `findDotNetTestResultsCobertura(rootDir, excludePatterns)`), JaCoCo (`JACOCO_CANDIDATES`), and Go (`GO_CANDIDATES`) candidates, and returns `merged.size > 0 ? merged : null`.

### 2.3 Exact `[startLine, endLine]` & Visibility Extractors
- **TypeScript / JavaScript (`packages/core/src/verifiers/ast/typescript-ast.ts`)**:
  - Precompute `exportedNames = new Set(sourceFile.getExportedDeclarations().keys())` once per `SourceFile` in `extractFunctionsTypeScriptAst` so re-exports (`export { fn }`) and default exports (`export default fn`) resolve accurately to `'public'`.
  - `resolveTsMemberVisibility(node: Node): FunctionVisibility`: returns `'non-public'` for `MethodDeclaration` / `GetAccessorDeclaration` / `SetAccessorDeclaration` / `PropertyDeclaration` having `PrivateKeyword`, `ProtectedKeyword`, or `#`-prefixed private identifier name; otherwise `'public'`.
  - `isExportedTsVariable(node: Node, exportedNames: ReadonlySet<string>): boolean`: checks `VariableDeclaration` -> `VariableStatement.isExported()` OR `exportedNames.has(varName)`.
  - `resolveTsFunctionVisibility(node: Node, exportedNames: ReadonlySet<string>): FunctionVisibility`:
    - `MethodDeclaration` / `GetAccessorDeclaration` / `SetAccessorDeclaration` -> `resolveTsMemberVisibility(node)`.
    - `FunctionDeclaration` -> `node.isExported() || node.isDefaultExport() || (Boolean(node.getName()) && exportedNames.has(node.getName()!)) ? 'public' : 'non-public'`.
    - `ArrowFunction` / `FunctionExpression`: if parent is `PropertyDeclaration` -> `resolveTsMemberVisibility(parent)`; if parent is `VariableDeclaration` -> `isExportedTsVariable(node, exportedNames) ? 'public' : 'non-public'`; otherwise `'non-public'`.
    - `ConstructorDeclaration` -> `'public'`.
    - All other / nested helpers -> `'non-public'`.
  - `buildNodeMetrics(node: Node, filePath: string, exportedNames: ReadonlySet<string>)`: sets `line = node.getStartLineNumber()`, `endLine = node.getEndLineNumber()`, and `visibility = resolveTsFunctionVisibility(node, exportedNames)`.
- **Python Native AST (`packages/core/src/verifiers/ast/python-ast.ts`)**:
  - Uses `end = node.end_lineno or (start + len(node.body))` (handling `end_lineno is None` safely) and emits `"endLine": end` and `"visibility": "non-public" if node.name.startswith("_") else "public"`.
- **Polyglot Scanner (`packages/core/src/verifiers/ast/polyglot-scanner.ts`)**:
  - `RawFunctionBlock`: add `endLine: number;` (0-based) and `visibility: FunctionVisibility;`.
  - `extractModifierPrefix(header: string): string`: strips inline `//` and `/* ... */` comments and leading `[...]` (C#) / `@...` (Java/Kotlin) attributes/annotations, returning ONLY the modifier prefix before the first `(` so parameter names, types, or parameter attributes never contaminate visibility classification.
  - `classifyJvmOrDotNetVisibility(prefix: string, ext: string): FunctionVisibility`:
    - If `/\b(private|protected|internal)\b/.test(prefix)` -> `'non-public'`.
    - If `/\bpublic\b/.test(prefix)` -> `'public'`.
    - Kotlin (`.kt`) defaults to `'public'` when no visibility modifier is present; C# (`.cs`) and Java (`.java`) default to `'non-public'` (private / package-private). Note: C# interface default methods omitting an explicit `public` modifier are conservatively classified `'non-public'` because brace-level scanning does not maintain enclosing interface AST context.
  - `classifyPolyglotVisibility(header: string, name: string, ext: string): FunctionVisibility`:
    - Computes `prefix = extractModifierPrefix(header)`.
    - `.py`: `name.startsWith('_') ? 'non-public' : 'public'`.
    - `.go`: `/^[A-Z]/.test(name) ? 'public' : 'non-public'`.
    - `.rs`: `/\bpub\s+(?:(?:async|unsafe|const|extern\s+(?:"[^"]*"\s+)?)\s*)*fn\b/.test(prefix) ? 'public' : 'non-public'` (`pub extern "C" fn` -> `'public'`; `pub(crate)` / `pub(super)` / bare `fn` -> `'non-public'`).
    - `.cs` / `.java` / `.kt`: delegates to `classifyJvmOrDotNetVisibility(prefix, ext)`.
    - `.c` / `.cpp` / `.cc` / `.cxx` / `.hpp`: `/\bstatic\b/.test(prefix) ? 'non-public' : 'public'`.
  - **Multiline Headers & Exact `endLine`**:
    - Python (`extractPythonFunctionsPolyglot`): track open parenthesis depth (`headerParenDepth`) while scanning a `def` signature so multiline headers `def foo(\n a: int,\n) -> int:` do not flush prematurely; `endLine` is the 0-based index of the last non-empty line in `fnLines`.
    - Brace & Allman headers: `collectAllmanHeader` returns the joined `header: parts.join(' ')` alongside `{ name, endIndex }` and passes `header` into `classifyPolyglotVisibility`; `BraceScanState` records `header` and exact closing-brace `endLine` (`lineIndex`), propagating `endLine: b.endLine + 1` and `visibility: b.visibility` into `calculatePolyglotMetrics`.

### 2.4 Visibility-Aware Gate 1 Engine (`packages/core/src/verifiers/quality-gate.ts`)
- `VALID_INDIRECT_COVERAGE_SCOPES: readonly IndirectCoverageScope[] = ['non-public', 'all', 'none']`.
- `createDefaultQualityPolicy()`: sets `indirect_coverage_scope: 'non-public'`.
- `applyIndirectCoverageScope(policy: QualityPolicy, rawScope: unknown): void`:
  - Extracted helper keeping `applyTestEnforcement` at `CC = 9 <= 10`. When `rawScope !== undefined`, validates `typeof rawScope === 'string'` and membership in `VALID_INDIRECT_COVERAGE_SCOPES`; on invalid value throws `[AI-SDLC Fail-Closed] Invalid thresholds.test_enforcement.indirect_coverage_scope: expected 'non-public' | 'all' | 'none'`.
- `applyTestEnforcement(policy: QualityPolicy, raw: unknown)`: delegates `enf.indirect_coverage_scope` to `applyIndirectCoverageScope`.
- `isIndirectCoverageAllowed(r: AnalysisResult, scope: IndirectCoverageScope): boolean`:
  - `'none'` -> `false`; `'all'` -> `true`; `'non-public'` -> `r.visibility === 'non-public'`.
- `isFunctionCoveredByLines(r: AnalysisResult, coveredLines: Map<string, Set<number>> | null): boolean`:
  - Resolves exact inclusive end line: `const endLine = r.endLine ?? (r.line + Math.max(1, r.loc) - 1);` (removes `+ 4` overflow).
  - Returns `true` iff any integer `ln` in `[r.line, endLine]` is present in `lines`.
- `isFunctionSatisfiedByTests(r: AnalysisResult, fnName: string, scope: IndirectCoverageScope, coveredLines: Map<string, Set<number>> | null, preSanitized: PreSanitizedTestFile[]): boolean`:
  - Extracted helper keeping `auditUnitTestsPerFunction` strictly within `CC <= 10`. Returns `true` if `(isIndirectCoverageAllowed(r, scope) && isFunctionCoveredByLines(r, coveredLines))` OR `isFunctionReferencedInPreSanitizedFiles(fnName, preSanitized)`.
- `auditUnitTestsPerFunction(results: AnalysisResult[], rootDir: string, testPatterns?: readonly string[], indirectCoverageScope: IndirectCoverageScope = 'non-public', excludePatterns?: readonly string[]): UntestedFunctionItem[]`:
  - Loads `coveredLines = indirectCoverageScope === 'none' ? null : readCoveredLinesByFile(rootDir, excludePatterns)`.
  - Delegates per-function evaluation to `isFunctionSatisfiedByTests`.
- `evaluateFullQualityGate`: forwards `policy.indirect_coverage_scope ?? 'non-public'` and `policy.exclude_patterns` to `auditUnitTestsPerFunction`.

## 3. Security & Error-Handling Invariants
- **Workspace Confinement & Symlink Protection**: Both recursive `.NET` `TestResults` discovery (`walkTestResultsCobertura`, capped at `MAX_WALK_DEPTH = 20`) and static coverage candidate loading (`mergeCandidateCoveredLines`) MUST enforce `isSafeWithinRoot(fullPath, realRoot)` before reading any file, skip excluded directories (`node_modules`, `.git`, `bin`, `obj`, etc.), and handle missing `rootDir` or regular-file `TestResults` without throwing.
- **Anti-DoS & Linear Parsing**: `parseGoCoverLineRange` uses whitespace splitting (zero backtracking regexes) and caps expanded spans at `MAX_GO_COVER_SPAN = 50_000`; `parseJacocoCoveredLines` / `collectJacocoSourcefileLines` use linear `indexOf` tag scanning (`scanXmlBlocks`) rejecting self-closing tags and supporting `"` and `'` quotes.
- **Fail-Closed Policy Parsing**: Invalid `indirect_coverage_scope` values throw a deterministic `[AI-SDLC Fail-Closed]` error instead of silently permitting `'all'`.
- **Fail-Closed Visibility Default**: Under `indirect_coverage_scope: 'non-public'`, if `r.visibility` is `undefined`, `isIndirectCoverageAllowed` returns `false` (requires direct unit-test reference).
- **Deterministic Ordering**: All directory traversals use `canonicalSort`, and multi-report union into `Set<number>` is commutative and idempotent.

## 4. License Policy Compliance (`license-policy.yaml`)
- Zero new external dependencies introduced.

## 5. Revision History

| Version | Date | Author | Description | Reference |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-23 | agent-system-architect | Contract-first technical design and helper decomposition | CHG-096-POLYGLOT-INDIRECT-COVERAGE |
| **1.0.1** | 2026-12-23 | agent-system-architect | Remediate Checkpoint 1 adversary & auditor findings (anti-DoS linear parsing, symlink guards, visibility edge cases, CC helpers) | CHG-096-POLYGLOT-INDIRECT-COVERAGE |

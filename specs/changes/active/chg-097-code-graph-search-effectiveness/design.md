---
id: DESIGN-CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
type: spec-design
change-id: CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
title: "Technical Design: Code Graph Search Effectiveness, Bidirectional Traversal, Razor Support, Compact Output, and Root Resolution"
version: "1.0.0"
schema-version: "1.0"
handoff: "HOF-CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS"
architecture-component: "CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS"
enclave: "SEC-ENC-DMZ"
status: draft
pdac-scope: cited
contracts:
  - component: "CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS"
    interface: "BidirectionalCodeGraphEngine"
    methods:
      - "resolveStartNodes"
      - "buildReverseEdgeIndex"
      - "projectCompactNode"
      - "traverseKHop"
      - "formatTargetNotFoundError"
      - "DefaultCodeGraphService.query"
      - "DefaultCodeGraphService.queryMultiple"
  - component: "CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS"
    interface: "CsharpMultiTargetImportResolver"
    methods:
      - "extractIdentifierTokens"
      - "resolveCsharpUsingTargets"
      - "resolveSameNamespaceCsharpTargets"
      - "resolveRazorReferenceTargets"
      - "resolveImportTargets"
  - component: "CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS"
    interface: "PolyglotRazorSignatureExtractor"
    methods:
      - "extractDeclarationSignature"
      - "extractRazorDirectives"
      - "extractRazorCodeBlock"
      - "extractRazorComponentRefs"
      - "PolyglotFallbackAdapter.extract"
  - component: "CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS"
    interface: "RootAwareMcpCodeGraphAdapter"
    methods:
      - "parseMcpCliArgs"
      - "queryMcpClientRoot"
      - "resolveEffectiveTargetRoot"
      - "registerQueryCodeGraphTool"
citations:
  - id: UC-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
    digest: sha256:59e954f20ddfe716754c711d1efa4a0b94af97d69c0e79dd170139fd14e8006f
    comment: Primary use case.
  - id: FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001
    digest: sha256:7b244e234163b4ec1b8116615e5eecbdbea4d7e30aff4ef58d95afc34f99206d
    comment: Functional requirements covering Issues #286-#290.
  - id: SB-097-NOMINAL-CODE-GRAPH-SEARCH-EFFECTIVENESS
    digest: sha256:6521fd0f16fbdb5642b4fc398a6aba837ba837d56c8ff71ec55586410007680c
    comment: Nominal behaviour contract.
  - id: SB-097-FAIL-1-UNMATCHED-TARGET-AND-ROOT-DIAGNOSTICS
    digest: sha256:65bb998afae0c79d280648cf0c5ff4271583892039d38376ed53d11c1c4dab53
    comment: Fail-closed root diagnostics contract.
  - id: CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
    digest: sha256:e78b579a09db2e381e613b777ef315545cfc2d8a54dca2ab94c86ed4af143bb8
    comment: Implementing architecture component.
---

# Technical Design: CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS

## 1. Architectural Mapping & Target Files
Maps to `CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS` (child of `CMP-CORE`, enclave `SEC-ENC-DMZ`), satisfying `FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001` (`SB-097-NOMINAL-CODE-GRAPH-SEARCH-EFFECTIVENESS`, `SB-097-FAIL-1-UNMATCHED-TARGET-AND-ROOT-DIAGNOSTICS`).

| Module | Target File | Responsibility |
| :--- | :--- | :--- |
| Domain Types | `packages/core/src/code-graph/types.ts` | Add `CodeGraphDirection`, `CodeGraphQueryOptions`, `SymbolSignature.line?: number`, `CODE_GRAPH_LIMITS.MAX_SUBSTRING_START_NODES`, optional `mtimeMs?`/`sha256?` on `CodeGraphNode`, and backward-compatible `query`/`queryMultiple` signatures. |
| Cache Sanitizer | `packages/core/src/code-graph/cache/fs-code-graph-cache.ts` | Preserve validated 1-indexed `line?: number` in `sanitizeSymbols`. |
| Multi-Target Resolver | `packages/core/src/code-graph/import-resolver.ts` | Add `ResolverContext.sourceIdentifiers`, `extractIdentifierTokens`, `resolveCsharpUsingTargets`, `resolveSameNamespaceCsharpTargets`, `resolveRazorReferenceTargets`, and `resolveImportTargets` while keeping `resolveImportTarget` and `resolveCsharpUsing` intact. |
| Polyglot & Razor Adapter | `packages/core/src/code-graph/adapters/polyglot-fallback-adapter.ts` | Add `.razor`/`.cshtml` support, linear-time Razor directive/`@code`/component extraction, real truncated `[UNTRUSTED_SRC]` declaration signatures, and 1-indexed `line` numbers. |
| Graph Service | `packages/core/src/code-graph/code-graph-service.ts` | Extend `EXCLUDED_DIRS` (`bin`, `obj`, `TestResults`, `StrykerOutput`, `.backup`), add `.razor`/`.cshtml` in `detectLanguage`, implement 5-tier `resolveStartNodes`, reverse-edge index + bidirectional `traverseKHop` with self-loop guard, `projectCompactNode`, and root-diagnostic `ERR_TARGET_NOT_FOUND`. |
| MCP Code Graph Tool | `packages/mcp/src/tools/code-graph.ts` | Expose `direction` (default `'both'`) and `compact` (default `true`) on `query_code_graph` and forward them to `DefaultCodeGraphService.query`. |
| MCP Root Confinement | `packages/mcp/src/tools/security.ts`, `packages/mcp/src/server.ts`, `packages/mcp/src/cli.ts` | Track explicit CLI `--root`, query MCP `server.server.listRoots()` safely when client exposes `roots` capability, enforce priority (`params.root` -> CLI `--root` -> `AISDLC_WORKSPACE_ROOT` -> MCP `roots/list` -> `process.cwd()`), and strictly pass every candidate through `resolveRoot`. |

```mermaid
sequenceDiagram
    participant Client as MCP Client / Agent
    participant MCP as @aisdlc/mcp (security.ts + code-graph.ts)
    participant Svc as DefaultCodeGraphService
    participant Adp as PolyglotFallbackAdapter
    participant Res as import-resolver.ts
    Client->>MCP: query_code_graph(target, depth?, direction='both', compact=true, root?)
    MCP->>MCP: resolveEffectiveTargetRoot (params.root -> CLI --root -> env -> roots/list -> cwd)
    MCP->>MCP: resolveRoot(candidate, confinementBase, options) [FS-Jail]
    MCP->>Svc: query(root, target, { depth, direction, compact })
    Svc->>Adp: extract(repoRoot, relPath, content) [excl. bin/obj/TestResults/StrykerOutput/.backup, incl. .razor/.cshtml]
    Adp-->>Svc: symbols (real signature, 1-indexed line) + imports
    Svc->>Svc: resolveStartNodes (5-tier fallback)
    alt startNodes.length === 0
        Svc-->>MCP: throw ERR_TARGET_NOT_FOUND (effective root + indexed count / .aisdlc hint)
    else startNodes.length > 0
        Svc->>Res: buildReverseEdgeIndex + resolveImportTargets (C# symbol cross-match, no self-loops)
        Svc->>Svc: traverseKHop (direction: both/out/in, projectCompactNode for hop > 0 when compact=true)
        Svc-->>MCP: CodeGraphQueryResult
    end
```

## 2. Contracts & Modular Helper Decomposition (Contract-Only)
Every new or modified function MUST adhere strictly to `CC <= 10`, `Cog <= 15`, `LOC <= 40`, and `MI >= 50`.

### 2.1 Core Types & Cache Sanitization (`packages/core/src/code-graph/types.ts`, `cache/fs-code-graph-cache.ts`)
- `CODE_GRAPH_LIMITS`: add `MAX_SUBSTRING_START_NODES: 10`.
- `export type CodeGraphDirection = 'both' | 'out' | 'in';`
- `export interface CodeGraphQueryOptions { readonly depth?: number; readonly direction?: CodeGraphDirection; readonly compact?: boolean; }`
- `SymbolSignature`: add `readonly line?: number;` (1-indexed positive integer).
- `CodeGraphNode`: make `mtimeMs?: number;` and `sha256?: string;` optional so compact neighbor nodes omit them cleanly without breaking cached full documents.
- `CodeGraphService`:
  - `query(repoRoot: string, target: string, depthOrOptions?: number | CodeGraphQueryOptions): Promise<CodeGraphQueryResult>;`
  - `queryMultiple(repoRoot: string, targets: readonly string[], depthOrOptions?: number | CodeGraphQueryOptions): Promise<CodeGraphQueryResult>;`
- `McpCodeGraphTools.queryCodeGraph`: extend args with `direction?: CodeGraphDirection; compact?: boolean;`.
- `sanitizeSymbols` (`fs-code-graph-cache.ts`): preserve `line: sym.line` whenever `typeof sym.line === 'number' && Number.isInteger(sym.line) && sym.line >= 1`.

### 2.2 Bidirectional Traversal, Self-Loop Guard & C# Multi-Target Resolution (#286)
- **`packages/core/src/code-graph/import-resolver.ts`**:
  - `ResolverContext`: add `readonly sourceIdentifiers?: ReadonlyMap<string, ReadonlySet<string>>;` (maps `relPath` -> set of identifier tokens `[A-Za-z_][A-Za-z0-9_]*` scanned linearly in $O(N)$).
  - `extractIdentifierTokens(content: string): ReadonlySet<string>`: linear regex scan (`/[A-Za-z_][A-Za-z0-9_]*/g`) returning a deduplicated `Set<string>`.
  - `collectCsharpNamespaceCandidates(fromPath: string, specifier: string, nodes: Record<string, CodeGraphNode>): string[]`: returns all `.cs` node keys (excluding `fromPath`) matching the longest namespace directory suffix of `specifier`, sorted canonically.
  - `filterCandidatesByExportedSymbols(candidates: readonly string[], nodes: Record<string, CodeGraphNode>, sourceIds: ReadonlySet<string> | undefined): string[]`: returns candidates that have at least one `exported` symbol whose `name` is present in `sourceIds`; when `sourceIds` is unavailable or yields zero matches, falls back conservatively to the matched candidates (capped to prevent fan-out explosion, e.g., `MAX_FALLBACK_NAMESPACE_TARGETS = 8`).
  - `resolveCsharpUsingTargets(fromPath: string, specifier: string, nodes: Record<string, CodeGraphNode>, context?: ResolverContext): string[]`: combines `collectCsharpNamespaceCandidates` and `filterCandidatesByExportedSymbols`.
  - `resolveSameNamespaceCsharpTargets(fromPath: string, nodes: Record<string, CodeGraphNode>, context?: ResolverContext): string[]`: for `.cs` files, finds sibling `.cs` files in `path.posix.dirname(fromPath)` (`k !== fromPath`) whose exported symbols appear in `context?.sourceIdentifiers?.get(fromPath)`.
  - `resolveRazorReferenceTargets(fromPath: string, specifier: string, nodes: Record<string, CodeGraphNode>, context?: ResolverContext): string[]`: resolves Razor `@using` namespaces via `resolveCsharpUsingTargets`, or matches `@inject`/`@inherits`/component type names against exported symbols in `.cs`/`.razor` nodes (excluding `fromPath`).
  - `resolveImportTargets(fromPath: string, specifier: string, nodes: Record<string, CodeGraphNode>, context?: ResolverContext): string[]`: dispatches `csharp` -> `resolveCsharpUsingTargets`, `razor` -> `resolveRazorReferenceTargets`, and all other languages -> `resolveImportTarget(...)` wrapped in a 0-or-1-element array, strictly filtering out `target === fromPath`.
  - Backward compatibility: `resolveImportTarget` and `resolveCsharpUsing` remain exported with unchanged signatures.
- **`packages/core/src/code-graph/code-graph-service.ts`**:
  - `normalizeQueryOptions(depthOrOptions?: number | CodeGraphQueryOptions): { depth: number; direction: CodeGraphDirection; compact: boolean }`: accepts `number | undefined` (defaults `direction: 'both'`, `compact: false`) or `CodeGraphQueryOptions` (defaults `depth: DEFAULT_DEPTH`, `direction: 'both'`, `compact: false`), validating `depth` via `validateDepth` and `direction` against `'both' | 'out' | 'in'`.
  - `buildSourceIdentifiersMap(repoRoot: string, doc: CodeGraphDocument): Map<string, ReadonlySet<string>>`: lazily builds identifier sets for `.cs` and `.razor`/`.cshtml` nodes via `assertConfinedPath` (skipping unreadable/oversized files safely).
  - `collectOutgoingTargets(doc: CodeGraphDocument, node: CodeGraphNode, context?: ResolverContext): Array<{ to: string; kind: CodeGraphEdge['kind'] }>`: resolves `node.imports`, `node.reexports`, and (for `csharp`) `resolveSameNamespaceCsharpTargets`, deduplicating and strictly excluding `to === node.path` (self-loop guard).
  - `buildReverseEdgeIndex(doc: CodeGraphDocument, context?: ResolverContext): Map<string, Array<{ from: string; kind: CodeGraphEdge['kind'] }>>`: iterates all nodes in sorted key order, invoking `collectOutgoingTargets` and indexing `to -> { from: node.path, kind }`.
  - `enqueueDirectionalNeighbors(...)`: enqueues outgoing targets when `direction === 'out' || direction === 'both'` and incoming callers from `reverseIndex` when `direction === 'in' || direction === 'both'`, never adding self-loops (`from === to`).
  - `traverseKHop(doc, startNodes, depth, context?, options?: { direction?: CodeGraphDirection; compact?: boolean })`: preserves existing 4-arg call compatibility (`direction = 'both'`, `compact = false`).

### 2.3 `.NET` Artifact Exclusion & Linear-Time Razor/Blazor Indexing (#287)
- `EXCLUDED_DIRS` in `code-graph-service.ts`: add `'bin'`, `'obj'`, `'TestResults'`, `'StrykerOutput'`, `'.backup'`.
- `detectLanguage` in `code-graph-service.ts` and `EXT_LANG_MAP` in `import-resolver.ts`: map `'.razor'` and `'.cshtml'` to `'razor'`.
- `SUPPORTED_EXTENSIONS` in `polyglot-fallback-adapter.ts`: add `'.razor'`, `'.cshtml'`.
- Linear-time Razor extraction helpers (in `polyglot-fallback-adapter.ts` or dedicated helper `packages/core/src/code-graph/adapters/razor-extractor.ts` imported by `PolyglotFallbackAdapter`):
  - `extractRazorDirectives(lines: readonly string[]): { symbols: SymbolSignature[]; imports: string[] }`: line-by-line scan (skipping lines `> MAX_LINE_CHARS`) extracting:
    - `@page "<route>"` -> exported `const` symbol with 1-indexed `line` and `[UNTRUSTED_SRC]` signature.
    - `@inherits <TypeName>` -> adds `<TypeName>` to `imports`.
    - `@using <Namespace>` -> adds `<Namespace>` to `imports`.
    - `@inject <ServiceType> <PropertyName>` -> adds `<ServiceType>` to `imports` and `SymbolSignature` (`kind: 'const'`, `line`, `exported: true`).
  - `extractRazorCodeBlock(lines: readonly string[]): { content: string; startLine: number } | null`: linear `indexOf` brace-depth scanner finding `@code { ... }` (and `@functions { ... }`), extracting inner C# body and its 1-based starting line offset without backtracking regexes, then delegating to `extractFunctionsPolyglot` + `extractTypeSymbols` with adjusted 1-indexed `line` numbers.
  - `extractRazorComponentRefs(lines: readonly string[]): string[]`: linear scan of markup lines outside `@code` for `<([A-Z][A-Za-z0-9_]*)\b` component tags (deduplicated, added to `imports` for cross-component graph resolution).

### 2.4 Real Signatures, 1-Indexed Line Numbers & Tiered Target Matching (#288)
- `extractDeclarationSignature(boundedLines: readonly string[], startLine1Based: number): string` in `polyglot-fallback-adapter.ts`:
  - Reads from `Math.max(0, startLine1Based - 1)` up to at most 5 lines until hitting `{`, `=>`, `;`, or `:` (for Python), strips the body tail, and passes the joined declaration through `sanitizeUntrustedSignature` (`[UNTRUSTED_SRC] ` prefix, control-char/fence stripping, `MAX_SIGNATURE_CHARS` cap).
- `parseTypeLine(line: string, ext: string, lineNumber: number)`: attaches `line: lineNumber` to emitted `SymbolSignature`.
- `PolyglotFallbackAdapter.extract`: attaches `line: fn.line` and real `extractDeclarationSignature(boundedLines, fn.line)` to every function symbol (never emitting synthetic `function <name>()`).
- `resolveStartNodes(doc: CodeGraphDocument, normTarget: string): string[]` in `code-graph-service.ts`:
  - Tier 1: Exact path (`Object.hasOwn(doc.nodes, normTarget)`) -> `[normTarget]`.
  - Tier 2: Exact symbol name (`s.name === normTarget`) -> sorted matching node paths.
  - Tier 3: Exact file basename (`path.posix.basename(k) === normTarget`) -> sorted matching node paths.
  - Tier 4: Case-insensitive exact path, basename, or symbol name (`lowerTarget = normTarget.toLowerCase()`) -> sorted matching node paths.
  - Tier 5: Bounded case-insensitive substring match on symbol name or path -> sorted matching node paths sliced to `CODE_GRAPH_LIMITS.MAX_SUBSTRING_START_NODES` (`10`).

### 2.5 Compact Output Projection (#289)
- `projectCompactNode(node: CodeGraphNode): CodeGraphNode` in `code-graph-service.ts`:
  - Returns `{ path: node.path, language: node.language, extractor: node.extractor, symbols: node.symbols.filter((s) => s.exported), imports: node.imports, ...(node.reexports?.length ? { reexports: node.reexports } : {}) }` — explicitly omitting `mtimeMs`, `sha256`, and non-exported symbols.
- In `traverseKHop`:
  - `const outputNode = compact && current.hop > 0 ? projectCompactNode(node) : node;`
  - Evaluates `canAddNode(state, outputNode)` and pushes `outputNode`, so `hop === 0` target nodes stay full while `hop > 0` neighbor nodes are compact and consume fewer payload bytes.
- In `packages/mcp/src/tools/code-graph.ts`:
  - `query_code_graph` schema adds `direction: z.enum(['both', 'out', 'in']).optional()` and `compact: z.boolean().optional()`.
  - Calls `graphService.query(root, params.target, { depth: params.depth, direction: params.direction ?? 'both', compact: params.compact ?? true })`.

### 2.6 MCP Default Root Resolution & Actionable `ERR_TARGET_NOT_FOUND` Diagnostics (#290)
- **`packages/mcp/src/cli.ts`**:
  - Extract `parseMcpCliArgs(argv: readonly string[]): { rootDir?: string; role?: string }`: sets `rootDir` ONLY when `--root <value>` is explicitly present in `argv` (leaving `rootDir: undefined` otherwise instead of eagerly binding `process.cwd()`).
- **`packages/mcp/src/server.ts`**:
  - Attaches `resolveMcpClientRoot: () => queryMcpClientRoot(server)` onto the options passed to `registerAllTools(server, mergedOptions)` so tools can query MCP `roots/list` lazily at invocation time after transport connection.
  - `queryMcpClientRoot(server: McpServer): Promise<string | undefined>`: checks `server.server.getClientCapabilities()?.roots`; if supported, calls `await server.server.listRoots()` inside `try/catch`, finds the first `file://` URI, converts it via `url.fileURLToPath(uri)`, and returns the path (returning `undefined` safely on any error or unsupported client).
- **`packages/mcp/src/tools/security.ts`**:
  - `RegisterToolsOptions`: add optional `resolveMcpClientRoot?: () => Promise<string | undefined>;`.
  - `resolveEffectiveTargetRoot(customRoot: string | undefined, options: RegisterToolsOptions): Promise<string>`:
    - Computes `confinementBase = options.rootDir ? path.resolve(options.rootDir) : process.cwd()`.
    - Priority order:
      1. `customRoot` (`params.root`) -> `resolveRoot(customRoot, confinementBase, options)`
      2. `options.rootDir` (explicit CLI `--root` or programmatic `rootDir`) -> `path.resolve(options.rootDir)`
      3. `process.env.AISDLC_WORKSPACE_ROOT?.trim()` -> `resolveRoot(envRoot, confinementBase, options)`
      4. `await options.resolveMcpClientRoot?.()` -> `resolveRoot(clientRoot, confinementBase, options)`
      5. Fallback -> `process.cwd()`
  - `executeSecuredTool`: awaits `resolveEffectiveTargetRoot(params.root as string | undefined, options)` inside the existing `try/catch` block so any confinement violation is audited and sanitized via `handleToolError`.
- **`packages/core/src/code-graph/code-graph-service.ts`**:
  - `formatTargetNotFoundError(target: string, repoRoot: string, indexedFileCount: number): string`:
    - Computes `resolvedRoot = path.resolve(repoRoot)` and `hasAisdlc = fs.existsSync(path.join(resolvedRoot, '.aisdlc'))`.
    - Always includes `resolvedRoot` and `indexedFileCount`; when `indexedFileCount === 0 || !hasAisdlc`, appends a diagnostic hint noting missing source files / missing `.aisdlc` directory and recommending `params.root`, `--root`, `AISDLC_WORKSPACE_ROOT`, or MCP `roots/list`.

## 3. Security & Error-Handling Invariants
- **Strict FS-Jail Confinement**: Every workspace root candidate from `params.root`, `AISDLC_WORKSPACE_ROOT`, or MCP `roots/list` MUST pass through `resolveRoot(candidate, confinementBase, options)`. `allowExternalRoots: false` and `allowedRoots` restrictions cannot be bypassed.
- **Anti-ReDoS Linear Parsing & Prompt-Injection Hygiene**: Razor `@code` brace scanning, directive extraction, component tag scanning, and polyglot signature extraction operate in $O(N)$ linear time with `MAX_LINE_CHARS = 4096` bounds; every signature is sanitized with `[UNTRUSTED_SRC]` and capped at `MAX_SIGNATURE_CHARS`.
- **Bounded Graph & Fallback Fan-Out**: Substring target fallback is capped at `MAX_SUBSTRING_START_NODES = 10`; traversal remains bounded by `MAX_NODES`, `MAX_EDGES`, `MAX_PAYLOAD_BYTES`, and `MAX_DEPTH`; self-loops (`from === to`) are unconditionally rejected.
- **Safe MCP `roots/list` Fallback**: If the MCP client does not advertise `roots` capability, is disconnected, returns non-`file://` URIs, or throws, `queryMcpClientRoot` returns `undefined` cleanly without failing the tool call.

## 4. License Policy Compliance (`license-policy.yaml`)
- Zero new external dependencies introduced.

## 5. Revision History

| Version | Date | Author | Description | Reference |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-28 | agent-system-architect | Contract-first technical design for Issues #286-#290 across @aisdlc/core and @aisdlc/mcp | CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS |

---
id: DESIGN-CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
type: spec-design
change-id: CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
title: "Technical Design: Code Graph Search Effectiveness, Bidirectional Traversal, Razor Support, Compact Output, and Root Resolution"
version: "1.0.1"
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
      - "buildGraphLookupIndex"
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
      - "extractRazorCodeBlocks"
      - "extractRazorComponentRefs"
      - "extractRazorFile"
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
    digest: sha256:510ad53a4197625478b4f49b9de5438dc76a46363cc6f11f8b5d2575d373683a
    comment: Implementing architecture component.
---

# Technical Design: CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS

## 1. Architectural Mapping & Target Files
Maps to `CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS` (child of `CMP-CORE`, enclave `SEC-ENC-DMZ`), satisfying `FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001` (`SB-097-NOMINAL-CODE-GRAPH-SEARCH-EFFECTIVENESS`, `SB-097-FAIL-1-UNMATCHED-TARGET-AND-ROOT-DIAGNOSTICS`).

| Module | Target File | Responsibility |
| :--- | :--- | :--- |
| Domain Types | `packages/core/src/code-graph/types.ts` | Add `CodeGraphDirection`, `CodeGraphQueryOptions`, `SymbolSignature.line?: number`, `CODE_GRAPH_LIMITS.MAX_SUBSTRING_START_NODES`, optional `mtimeMs?`/`sha256?` on `CodeGraphNode`, and backward-compatible `query`/`queryMultiple` signatures. |
| Cache Sanitizer | `packages/core/src/code-graph/cache/fs-code-graph-cache.ts` | Preserve validated 1-indexed `line?: number` in `sanitizeSymbols` and sanitize `imports`/`reexports` and symbol names against control chars, markdown fences, and prompt-injection tokens. |
| Multi-Target Resolver | `packages/core/src/code-graph/import-resolver.ts` | Add `GraphLookupIndex` (`csFilesByDir`, `nodesByExportedSymbol`, `razorByBasename`), `ResolverContext.lookupIndex`, `ResolverContext.sourceIdentifiers`, `buildGraphLookupIndex`, `extractIdentifierTokens`, `resolveCsharpUsingTargets`, `resolveSameNamespaceCsharpTargets`, `resolveRazorReferenceTargets`, and `resolveImportTargets` while keeping `resolveImportTarget` and `resolveCsharpUsing` intact. |
| Razor Extractor | `packages/core/src/code-graph/adapters/razor-extractor.ts` | Dedicated linear-time `.razor`/`.cshtml` extractor supporting directives (`@page`, `@inherits`, `@using`, `@inject`), multiple `@code`/`@functions` blocks with string/comment-aware brace scanning, C# visibility classification, filename-derived exported component symbol, component refs, and strict identifier/prompt-injection sanitization. |
| Polyglot Adapter | `packages/core/src/code-graph/adapters/polyglot-fallback-adapter.ts` | Add `.razor`/`.cshtml` dispatch to `extractRazorFile`, preserve exact 1-indexed line numbers via `.map()` (not `.filter()`), and emit real truncated `[UNTRUSTED_SRC]` declaration signatures. |
| Graph Service | `packages/core/src/code-graph/code-graph-service.ts` | Extend `EXCLUDED_DIRS` (`bin`, `obj`, `TestResults`, `StrykerOutput`, `.backup`), add `.razor`/`.cshtml` in `detectLanguage`, implement 5-tier `resolveStartNodes` (`normTarget.length >= 3` for Tier 5), build `reverseIndex` only when `depth > 0 && (direction === 'in' || direction === 'both')`, keep `traverseKHop` 100% pure in-memory, preserve `enqueueSpecifiers`/`enqueueNeighbors` exports, implement `projectCompactNode`, and emit home-dir-redacted/target-sanitized `ERR_TARGET_NOT_FOUND`. |
| MCP Code Graph Tool | `packages/mcp/src/tools/code-graph.ts` | Expose `direction` (default `'both'`) and `compact` (default `true`) on `query_code_graph` and forward them to `DefaultCodeGraphService.query`. |
| MCP Root Confinement | `packages/mcp/src/tools/security.ts`, `packages/mcp/src/server.ts`, `packages/mcp/src/cli.ts` | Track explicit CLI `--root`, query MCP `server.server.listRoots()` with strict `file://` + empty/`localhost` host + anti-UNC/anti-`\0` checks, canonicalize symlinks via nearest existing ancestor `fs.realpathSync` in `assertWithinRoot` / `checkAllowedRoots`, reject `\0` in `resolveRoot`, enforce priority (`params.root` -> CLI `--root` -> `AISDLC_WORKSPACE_ROOT` -> MCP `roots/list` -> `process.cwd()`), and pass resolved `targetRoot` to `handleToolError`. |

```mermaid
sequenceDiagram
    participant Client as MCP Client / Agent
    participant MCP as @aisdlc/mcp (security.ts + code-graph.ts)
    participant Svc as DefaultCodeGraphService
    participant Adp as PolyglotFallbackAdapter + razor-extractor.ts
    participant Res as import-resolver.ts (GraphLookupIndex)
    Client->>MCP: query_code_graph(target, depth?, direction='both', compact=true, root?)
    MCP->>MCP: resolveEffectiveTargetRoot (params.root -> CLI --root -> env -> roots/list -> cwd)
    MCP->>MCP: resolveRoot + realpath canonicalization [FS-Jail, anti-UNC, anti-symlink]
    MCP->>Svc: query(root, target, { depth, direction, compact })
    Svc->>Adp: extract(repoRoot, relPath, content) [excl. bin/obj/TestResults/StrykerOutput/.backup, incl. .razor/.cshtml]
    Adp-->>Svc: symbols (real signature, exact 1-indexed line) + sanitized imports
    Svc->>Svc: resolveStartNodes (5-tier fallback, Tier 5 requires len >= 3)
    alt startNodes.length === 0
        Svc-->>MCP: throw ERR_TARGET_NOT_FOUND (sanitized target + <HOME>-redacted root + hint)
    else startNodes.length > 0
        Svc->>Res: buildGraphLookupIndex (O(N)) + bounded lazy sourceIdentifiers (outside traverseKHop)
        Svc->>Svc: traverseKHop (pure in-memory, reverseIndex iff depth>0 & in/both, projectCompactNode for hop>0)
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
- `sanitizeControlAndFences(raw: string, maxLen: number): string` (`fs-code-graph-cache.ts`): strips control chars (`[\u0000-\u001f\u007f]`), markdown fences (`` ``` ``), and `<|...|>` prompt-injection markers, and truncates to `maxLen`.
- `sanitizeSymbols` & `sanitizeNode` (`fs-code-graph-cache.ts`):
  - Apply `sanitizeControlAndFences` on symbol `name`, `signature`, `imports`, and `reexports` in addition to `redactSensitiveText`.
  - Preserve `line: sym.line` whenever `typeof sym.line === 'number' && Number.isInteger(sym.line) && sym.line >= 1`.

### 2.2 Bidirectional Traversal, $O(N)$ Pre-Indexed C# Resolution & Self-Loop Guard (#286, B2)
- **`packages/core/src/code-graph/import-resolver.ts`**:
  - `export interface GraphLookupIndex`:
    - `readonly csFilesByDir: ReadonlyMap<string, readonly string[]>;` (directory -> canonically sorted `.cs` keys)
    - `readonly csDirsSorted: readonly string[];` (canonically sorted unique `.cs` directories)
    - `readonly nodesByExportedSymbol: ReadonlyMap<string, readonly string[]>;` (exported symbol name -> sorted `.cs`/`.razor`/`.cshtml` keys)
    - `readonly razorByBasename: ReadonlyMap<string, readonly string[]>;` (basename without extension -> sorted `.razor`/`.cshtml` keys)
  - `ResolverContext`: add `readonly lookupIndex?: GraphLookupIndex;` and `readonly sourceIdentifiers?: ReadonlyMap<string, ReadonlySet<string>>;`.
  - `buildGraphLookupIndex(nodes: Record<string, CodeGraphNode>): GraphLookupIndex`: single $O(N)$ pass over `Object.keys(nodes).sort()`, populating `csFilesByDir`, `csDirsSorted`, `nodesByExportedSymbol`, and `razorByBasename` once per query so per-import resolution never re-scans/re-sorts `Object.keys(nodes)`.
  - `extractIdentifierTokens(content: string): ReadonlySet<string>`: linear regex scan (`/[A-Za-z_][A-Za-z0-9_]*/g`) returning a deduplicated `Set<string>`.
  - `collectCsharpNamespaceCandidates(fromPath: string, specifier: string, nodes: Record<string, CodeGraphNode>, lookupIndex?: GraphLookupIndex): string[]`: uses `lookupIndex.csDirsSorted` / `csFilesByDir` (falling back to building a lightweight scan only if `lookupIndex` is omitted in direct unit calls) to collect all `.cs` files (excluding `fromPath`) in directories matching the longest namespace suffix of `specifier`.
  - `filterCandidatesByExportedSymbols(candidates: readonly string[], nodes: Record<string, CodeGraphNode>, sourceIds: ReadonlySet<string> | undefined): string[]`: returns candidates that have at least one `exported` symbol whose `name` is in `sourceIds`; when `sourceIds` is unavailable or yields zero matches, falls back conservatively to the matched candidates capped at `MAX_FALLBACK_NAMESPACE_TARGETS = 8`.
  - `resolveCsharpUsingTargets(fromPath: string, specifier: string, nodes: Record<string, CodeGraphNode>, context?: ResolverContext): string[]`: combines `collectCsharpNamespaceCandidates` and `filterCandidatesByExportedSymbols`.
  - `resolveSameNamespaceCsharpTargets(fromPath: string, nodes: Record<string, CodeGraphNode>, context?: ResolverContext): string[]`: looks up sibling `.cs` files in `path.posix.dirname(fromPath)` via `lookupIndex.csFilesByDir` (`k !== fromPath`) and returns those whose exported symbols appear in `context?.sourceIdentifiers?.get(fromPath)`.
  - `resolveRazorReferenceTargets(fromPath: string, specifier: string, nodes: Record<string, CodeGraphNode>, context?: ResolverContext): string[]`: resolves Razor `@using` namespaces via `resolveCsharpUsingTargets`, and resolves `@inject`/`@inherits`/component names via `lookupIndex.nodesByExportedSymbol` and `lookupIndex.razorByBasename` (strictly excluding `fromPath`).
  - `resolveImportTargets(fromPath: string, specifier: string, nodes: Record<string, CodeGraphNode>, context?: ResolverContext): string[]`: dispatches `csharp` -> `resolveCsharpUsingTargets`, `razor` -> `resolveRazorReferenceTargets`, and all other languages -> `resolveImportTarget(...)` wrapped in a 0-or-1-element array, strictly filtering out `target === fromPath`.
  - Backward compatibility: `resolveImportTarget` and `resolveCsharpUsing` remain exported with unchanged signatures.
- **`packages/core/src/code-graph/code-graph-service.ts`**:
  - Constants: `MAX_IDENTIFIER_READ_FILES = 250` and `MAX_IDENTIFIER_READ_BYTES = 4 * 1024 * 1024`.
  - `normalizeQueryOptions(depthOrOptions?: number | CodeGraphQueryOptions): { depth: number; direction: CodeGraphDirection; compact: boolean }`: accepts `number | undefined` (defaults `direction: 'both'`, `compact: false`) or `CodeGraphQueryOptions` (defaults `depth: DEFAULT_DEPTH`, `direction: 'both'`, `compact: false`), validating `depth` via `validateDepth` and `direction` against `'both' | 'out' | 'in'`.
  - `buildSourceIdentifiersMap(repoRoot: string, doc: CodeGraphDocument, candidatePaths: readonly string[]): Map<string, ReadonlySet<string>>`: runs strictly outside `traverseKHop` inside `query`/`queryMultiple` (never inside `traverseKHop`), reading ONLY `.cs`/`.razor`/`.cshtml` files in `candidatePaths` (when `direction === 'out'`, bounded to reachable/start candidates; when `direction === 'in' | 'both'`, bounded to `.cs`/`.razor` nodes capped by `MAX_IDENTIFIER_READ_FILES` and `MAX_IDENTIFIER_READ_BYTES`) via `assertConfinedPath`.
  - `collectOutgoingTargets(doc: CodeGraphDocument, node: CodeGraphNode, context?: ResolverContext): Array<{ to: string; kind: CodeGraphEdge['kind'] }>`: resolves `node.imports`, `node.reexports`, and (for `csharp`) `resolveSameNamespaceCsharpTargets`, deduplicating and strictly excluding `to === node.path` (self-loop guard).
  - `buildReverseEdgeIndex(doc: CodeGraphDocument, context?: ResolverContext): Map<string, Array<{ from: string; kind: CodeGraphEdge['kind'] }>>`: invoked ONLY when `depth > 0 && (direction === 'in' || direction === 'both')`; iterates all nodes in sorted key order, invoking `collectOutgoingTargets` and indexing `to -> { from: node.path, kind }`.
  - Preserve `enqueueSpecifiers` and `enqueueNeighbors` exports in `code-graph-service.ts` for backward compatibility with existing unit tests.
  - `traverseKHop(doc, startNodes, depth, context?, options?: { direction?: CodeGraphDirection; compact?: boolean })`: **100% pure in-memory** (zero `fs` calls); builds `reverseIndex` only when `depth > 0 && (direction === 'in' || direction === 'both')`; preserves existing 4-arg call compatibility (`direction = 'both'`, `compact = false`).

### 2.3 `.NET` Artifact Exclusion & Linear-Time Razor/Blazor Indexing (#287, B3, B4, A1)
- `EXCLUDED_DIRS` in `code-graph-service.ts`: add `'bin'`, `'obj'`, `'TestResults'`, `'StrykerOutput'`, `'.backup'`.
- `detectLanguage` in `code-graph-service.ts` and `EXT_LANG_MAP` in `import-resolver.ts`: map `'.razor'` and `'.cshtml'` to `'razor'`.
- `SUPPORTED_EXTENSIONS` in `polyglot-fallback-adapter.ts`: add `'.razor'`, `'.cshtml'`.
- **Dedicated Module `packages/core/src/code-graph/adapters/razor-extractor.ts`**:
  - Strict identifier/namespace validation regex: `SAFE_IDENTIFIER_REGEX = /^[A-Za-z_][A-Za-z0-9_.]*$/`. Every extracted `@using`, `@inherits`, `@inject` type, and component reference MUST match `SAFE_IDENTIFIER_REGEX` before being added to `imports`.
  - `sanitizeRazorToken(raw: string): string`: strips control chars (`[\u0000-\u001f\u007f]`), markdown fences (`` ``` ``), and `<|...|>` markers, and caps length at `CODE_GRAPH_LIMITS.MAX_SIGNATURE_CHARS`.
  - `extractRazorDirectives(lines: readonly string[]): { symbols: SymbolSignature[]; imports: string[] }`: line-by-line scan extracting:
    - `@page "<route>"` -> exported `const` symbol with `sanitizeRazorToken` applied to both `name` and `[UNTRUSTED_SRC]` `signature`, and exact 1-indexed `line`.
    - `@inherits <TypeName>` -> validated against `SAFE_IDENTIFIER_REGEX`, added to `imports`.
    - `@using <Namespace>` -> validated against `SAFE_IDENTIFIER_REGEX`, added to `imports`.
    - `@inject <ServiceType> <PropertyName>` -> `<ServiceType>` validated against `SAFE_IDENTIFIER_REGEX` and added to `imports`; `<PropertyName>` emitted as exported `const` symbol with exact 1-indexed `line` and `[UNTRUSTED_SRC]` signature.
  - `extractRazorCodeBlocks(lines: readonly string[]): Array<{ content: string; startLine: number }>`: linear-time state-machine brace scanner supporting **multiple** `@code { ... }` and `@functions { ... }` blocks while tracking C# string literals (`"..."`, `@"..."`, `'...'`) and comments (`// ...`, `/* ... */`) so braces inside strings or comments never prematurely close a block.
  - `extractRazorComponentRefs(lines: readonly string[], codeLineRanges: ReadonlyArray<{ start: number; end: number }>): string[]`: linear scan of markup lines outside `@code`/`@functions` blocks for `<([A-Z][A-Za-z0-9_]*)\b` component tags validated against `SAFE_IDENTIFIER_REGEX` (deduplicated, added to `imports`).
  - `extractRazorFile(relativePath: string, boundedLines: readonly string[]): AdapterExtractResult`:
    - Emits a filename-derived exported component symbol for `.razor` files (e.g., `Pages/BillingModal.razor` -> `{ name: 'BillingModal', kind: 'class', signature: '[UNTRUSTED_SRC] component BillingModal', exported: true, line: 1 }`) when the basename matches `^[A-Za-z_][A-Za-z0-9_]*$` (A1).
    - For each block from `extractRazorCodeBlocks`, invokes `extractFunctionsPolyglot(block.content, `${relativePath}.cs`)` and `extractTypeSymbols(block.content, '.cs')` using C# visibility rules (`.cs`), offsets every symbol's `line` by `block.startLine - 1`, and extracts real `[UNTRUSTED_SRC]` signatures.

### 2.4 Real Signatures, Exact 1-Indexed Line Numbers & Tiered Target Matching (#288, B3, A2)
- In `PolyglotFallbackAdapter.extract` (`packages/core/src/code-graph/adapters/polyglot-fallback-adapter.ts`):
  - Replace `.filter((l) => l.length <= MAX_LINE_CHARS)` with `const boundedLines = content.split('\n').map((l) => (l.length <= MAX_LINE_CHARS ? l : ''));` so line indices never shift and 1-indexed `line` numbers remain exact even when a preceding line exceeds `MAX_LINE_CHARS` (B3).
  - If `ext === '.razor' || ext === '.cshtml'`, delegate directly to `extractRazorFile(relativePath, boundedLines)`.
- `extractDeclarationSignature(boundedLines: readonly string[], startLine1Based: number): string`:
  - Reads from `Math.max(0, startLine1Based - 1)` up to at most 5 lines until hitting `{`, `=>`, `;`, or `:` (for Python), strips the body tail, and passes the joined declaration through `sanitizeUntrustedSignature` (`[UNTRUSTED_SRC] ` prefix, control-char/fence stripping, `MAX_SIGNATURE_CHARS` cap).
- `parseTypeLine(line: string, ext: string, lineNumber: number)`: attaches `line: lineNumber` to emitted `SymbolSignature`.
- `resolveStartNodes(doc: CodeGraphDocument, normTarget: string): string[]` in `code-graph-service.ts`:
  - Tier 1: Exact path (`Object.hasOwn(doc.nodes, normTarget)`) -> `[normTarget]`.
  - Tier 2: Exact symbol name (`s.name === normTarget`) -> sorted matching node paths.
  - Tier 3: Exact file basename (`path.posix.basename(k) === normTarget`) -> sorted matching node paths.
  - Tier 4: Case-insensitive exact path, basename, or symbol name (`lowerTarget = normTarget.toLowerCase()`) -> sorted matching node paths.
  - Tier 5: Only when `normTarget.length >= 3` (A2), bounded case-insensitive substring match on symbol name or path -> sorted matching node paths sliced to `CODE_GRAPH_LIMITS.MAX_SUBSTRING_START_NODES` (`10`).

### 2.5 Compact Output Projection (#289)
- `projectCompactNode(node: CodeGraphNode): CodeGraphNode` in `code-graph-service.ts`:
  - Returns `{ path: node.path, language: node.language, extractor: node.extractor, symbols: node.symbols.filter((s) => s.exported), imports: node.imports, ...(node.reexports?.length ? { reexports: node.reexports } : {}) }` — explicitly omitting `mtimeMs`, `sha256`, and non-exported symbols.
- In `traverseKHop`:
  - `const outputNode = compact && current.hop > 0 ? projectCompactNode(node) : node;`
  - Evaluates `canAddNode(state, outputNode)` and pushes `outputNode`, so `hop === 0` target nodes stay full while `hop > 0` neighbor nodes are compact and consume fewer payload bytes.
- In `packages/mcp/src/tools/code-graph.ts`:
  - `query_code_graph` schema adds `direction: z.enum(['both', 'out', 'in']).optional()` and `compact: z.boolean().optional()`.
  - Calls `graphService.query(root, params.target, { depth: params.depth, direction: params.direction ?? 'both', compact: params.compact ?? true })`.

### 2.6 MCP Default Root Resolution, Symlink/UNC Confinement & Redacted `ERR_TARGET_NOT_FOUND` (#290, B1, B5, A3)
- **`packages/mcp/src/cli.ts`**:
  - Extract `parseMcpCliArgs(argv: readonly string[]): { rootDir?: string; role?: string }`: sets `rootDir` ONLY when `--root <value>` is explicitly present in `argv` (leaving `rootDir: undefined` otherwise instead of eagerly binding `process.cwd()`).
- **`packages/mcp/src/server.ts`**:
  - Attaches `resolveMcpClientRoot: () => queryMcpClientRoot(server)` onto the options passed to `registerAllTools(server, mergedOptions)`.
  - `queryMcpClientRoot(server: McpServer): Promise<string | undefined>`:
    - Checks `server.server.getClientCapabilities()?.roots`; if supported, calls `await server.server.listRoots()` inside `try/catch`.
    - For each returned root URI, parses with `new URL(uri)`, strictly requires `parsed.protocol === 'file:'` and `(parsed.hostname === '' || parsed.hostname === 'localhost')`, converts via `url.fileURLToPath(parsed)`, and rejects any resulting path containing `\0` or starting with UNC prefix (`^\\\\` or `^//`) (B1). Returns the first valid path or `undefined`.
- **`packages/mcp/src/tools/security.ts`**:
  - `canonicalizeViaNearestAncestor(targetPath: string): string`: walks up to the nearest existing ancestor, calls `fs.realpathSync(cursor)`, and re-attaches non-existent tail segments (matching `assertConfinedPath` in `@aisdlc/core`).
  - `assertWithinRoot` and `checkAllowedRoots`: canonicalize both base/allowed roots and candidate target via `canonicalizeViaNearestAncestor` before computing `path.relative`, blocking symlink/junction escapes outside the workspace or `allowedRoots` (B1).
  - `resolveRoot`: rejects `\0` in `customRoot` immediately with a security violation error before resolving (B1).
  - `RegisterToolsOptions`: add optional `resolveMcpClientRoot?: () => Promise<string | undefined>;`.
  - `resolveEffectiveTargetRoot(customRoot: string | undefined, options: RegisterToolsOptions): Promise<string>`:
    - Computes `confinementBase = options.rootDir ? path.resolve(options.rootDir) : process.cwd()`.
    - Priority order:
      1. `customRoot` (`params.root`) -> `resolveRoot(customRoot, confinementBase, options)`
      2. `options.rootDir` (explicit CLI `--root` or programmatic `rootDir`) -> `path.resolve(options.rootDir)`
      3. `process.env.AISDLC_WORKSPACE_ROOT?.trim()` -> `resolveRoot(envRoot, confinementBase, options)`
      4. `await options.resolveMcpClientRoot?.()` -> `resolveRoot(clientRoot, confinementBase, options)`
      5. Fallback -> `process.cwd()`
  - `executeSecuredTool`: tracks `let activeRoot = baseRoot;`, updates `activeRoot = targetRoot` immediately after `resolveEffectiveTargetRoot` succeeds, and passes `activeRoot` into `handleToolError` so DLP policy and error redaction use the resolved workspace root (A3).
- **`packages/core/src/code-graph/code-graph-service.ts`**:
  - `redactHomeDir(rawPath: string): string`: replaces `os.homedir()` prefix (handling native backslashes, POSIX forward slashes, and case-insensitive Windows drive letters) with `<HOME>` so host usernames are never leaked (`PRIV-REQ-065-CODE-GRAPH-DATA-MINIMIZATION-001`, B5).
  - `formatTargetNotFoundError(target: string, repoRoot: string, indexedFileCount: number): string`:
    - Sanitizes `target` by stripping control chars (`[\u0000-\u001f\u007f]`) and capping at `120` chars (B5).
    - Computes `resolvedRoot = path.resolve(repoRoot)`, `displayRoot = redactHomeDir(resolvedRoot)`, and `hasAisdlc = fs.existsSync(path.join(resolvedRoot, '.aisdlc'))`.
    - Always includes `displayRoot` and `indexedFileCount`; when `indexedFileCount === 0 || !hasAisdlc`, appends a diagnostic hint noting missing source files / missing `.aisdlc` directory and recommending `params.root`, `--root`, `AISDLC_WORKSPACE_ROOT`, or MCP `roots/list`.

## 3. Security & Error-Handling Invariants
- **Strict FS-Jail, Anti-UNC & Anti-Symlink Confinement (B1)**: `queryMcpClientRoot` rejects non-`file:` URIs, remote hostnames, UNC paths (`^\\\\`), and `\0`; `resolveRoot` rejects `\0`; `assertWithinRoot` and `checkAllowedRoots` canonicalize paths via nearest existing ancestor `fs.realpathSync` so symlinks/junctions cannot bypass `allowExternalRoots: false` or `allowedRoots`.
- **Bounded $O(N)$ Resolution & Zero Disk I/O in Traversal (B2)**: `GraphLookupIndex` is constructed once per query in $O(N)$; `reverseIndex` is built only when `depth > 0 && (direction === 'in' || direction === 'both')`; `buildSourceIdentifiersMap` is capped at `MAX_IDENTIFIER_READ_FILES = 250` and `MAX_IDENTIFIER_READ_BYTES = 4 MB` and runs outside `traverseKHop`.
- **Anti-ReDoS Linear Parsing & Prompt-Injection Hygiene (B3, B4)**: Razor `@code`/`@functions` scanning tracks strings and comments in $O(N)$ linear time; `.map()` preserves exact 1-indexed line numbers; Razor directives/component imports enforce `SAFE_IDENTIFIER_REGEX` and `@page`/imports/names strip control chars, markdown fences, and `<|...|>` in both `razor-extractor.ts` and `FsCodeGraphCache`.
- **Data Minimization & Error Sanitization (B5)**: `formatTargetNotFoundError` redacts `os.homedir()` to `<HOME>` and caps/strips control chars from `target` (`<= 120` chars), preserving `PRIV-REQ-065-CODE-GRAPH-DATA-MINIMIZATION-001`.
- **Bounded Graph & Fallback Fan-Out (A2)**: Tier 5 substring fallback requires `normTarget.length >= 3` and is capped at `MAX_SUBSTRING_START_NODES = 10`; traversal remains bounded by `MAX_NODES`, `MAX_EDGES`, `MAX_PAYLOAD_BYTES`, and `MAX_DEPTH`; self-loops (`from === to`) are unconditionally rejected.

## 4. License Policy Compliance (`license-policy.yaml`)
- Zero new external dependencies introduced.

## 5. Revision History

| Version | Date | Author | Description | Reference |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-28 | agent-system-architect | Contract-first technical design for Issues #286-#290 across @aisdlc/core and @aisdlc/mcp | CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS |
| **1.0.1** | 2026-12-28 | agent-system-architect | Remediate Checkpoint 1 adversary & auditor findings (B1-B5, A1-A3: UNC/symlink confinement, O(N) lookup index & bounded reads, dedicated razor-extractor.ts with string/comment-aware brace scanner & exact line map, prompt-injection sanitization, home-dir redaction, Tier 5 min length) | CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS |

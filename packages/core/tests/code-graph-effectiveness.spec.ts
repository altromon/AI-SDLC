// Architecture Verification: CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
/**
 * RED Phase Unit & Integration Suite for CHG-097 Code Graph Search Effectiveness (@aisdlc/core)
 * Cites: FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001, SB-097-NOMINAL-CODE-GRAPH-SEARCH-EFFECTIVENESS,
 *        SB-097-FAIL-1-UNMATCHED-TARGET-AND-ROOT-DIAGNOSTICS, PRIV-REQ-065-CODE-GRAPH-DATA-MINIMIZATION-001
 * Tag: @CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS @automated
 */
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  CODE_GRAPH_LIMITS,
  type CodeGraphDocument,
  type CodeGraphQueryResult,
} from '../src/code-graph/types.js';
import {
  addSpecTargets,
  buildQueryContext,
  buildReverseEdgeIndex,
  buildSourceIdentifiersMap,
  collectOutgoingTargets,
  createTargetPusher,
  DefaultCodeGraphService,
  enqueueIncomingNeighbors,
  expandHopNeighbors,
  formatTargetNotFoundError,
  matchBoundedSubstring,
  matchCaseInsensitiveExact,
  normalizeQueryOptions,
  projectCompactNode,
  redactHomeDir,
  replaceHomePrefix,
  resolveStartNodes,
  traverseKHop,
  visitBfsEntry,
  type BfsState,
} from '../src/code-graph/code-graph-service.js';
import {
  extractDeclarationSignature,
  mapFnMetricToSymbol,
  PolyglotFallbackAdapter,
  sanitizeUntrustedSignature,
  withOptionalLine,
} from '../src/code-graph/adapters/polyglot-fallback-adapter.js';
import {
  advanceCommentOrVerbatim,
  advanceQuotedLiteral,
  advanceRazorToken,
  buildComponentSymbol,
  collectSingleCodeBlock,
  createInitialBraceState,
  enterLiteralOrComment,
  extractRazorCodeBlocks,
  extractRazorComponentRefs,
  extractRazorDirectives,
  extractRazorFile,
  extractSymbolsFromCodeBlock,
  isInsideLiteralOrComment,
  isLineInRanges,
  mapBlockFnMetric,
  parsePageOrInheritsDirective,
  parseUsingOrInjectDirective,
  sanitizeRazorToken,
  scanCodeBlockLine,
  updateBraceDepth,
} from '../src/code-graph/adapters/razor-extractor.js';
import { sanitizeControlAndFences } from '../src/code-graph/cache/fs-code-graph-cache.js';
import {
  addNonSelfTargets,
  buildGraphLookupIndex,
  collectCsFilesMatchingSuffix,
  collectCsharpNamespaceCandidates,
  extractIdentifierTokens,
  filterCandidatesByExportedSymbols,
  indexSingleNode,
  pushMapEntry,
  resolveCsharpUsingTargets,
  resolveImportTargets,
  resolveRazorReferenceTargets,
  resolveSameNamespaceCsharpTargets,
} from '../src/code-graph/import-resolver.js';

interface ExtendedQueryOptions {
  depth?: number;
  direction?: 'both' | 'in' | 'out';
  compact?: boolean;
}

type ExtendedCodeGraphService = {
  indexRepository(repoRoot: string): Promise<CodeGraphDocument>;
  query(
    repoRoot: string,
    target: string,
    depthOrOptions?: number | ExtendedQueryOptions
  ): Promise<CodeGraphQueryResult>;
};

type SymbolWithLine = {
  name: string;
  kind: string;
  signature: string;
  exported: boolean;
  line?: number;
};

describe('CHG-097: Code Graph Search Effectiveness (@aisdlc/core)', () => {
  const tmpDirs: string[] = [];

  function makeTmpDir(prefix: string): string {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
    tmpDirs.push(dir);
    return dir;
  }

  function writeRel(root: string, relPath: string, content: string): void {
    const full = path.join(root, relPath);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf-8');
  }

  afterEach(() => {
    for (const dir of tmpDirs.splice(0)) {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    }
  });

  describe('#286: Bidirectional traversal, C# multi-target using resolution, same-namespace edges & zero self-loops', () => {
    function createCsharpWorkspace(): string {
      const root = makeTmpDir('aisdlc-097-286-');
      writeRel(
        root,
        'Services/BillingService.cs',
        [
          'namespace App.Services {',
          '  public class BillingService {',
          '    private readonly HelperService _helper = new HelperService();',
          '    public bool Charge(string tenantId) { return _helper.Audit(tenantId); }',
          '  }',
          '}',
        ].join('\n')
      );
      writeRel(
        root,
        'Services/InvoiceRepository.cs',
        [
          'namespace App.Services {',
          '  public class InvoiceRepository {',
          '    public void SaveInvoice(string id) {}',
          '  }',
          '}',
        ].join('\n')
      );
      writeRel(
        root,
        'Services/HelperService.cs',
        [
          'namespace App.Services {',
          '  public class HelperService {',
          '    public bool Audit(string tenantId) { return true; }',
          '  }',
          '}',
        ].join('\n')
      );
      writeRel(
        root,
        'Services/UnusedService.cs',
        [
          'namespace App.Services {',
          '  public class UnusedService {',
          '    public void NeverCalled() {}',
          '  }',
          '}',
        ].join('\n')
      );
      writeRel(
        root,
        'Guards/QuotaGuard.cs',
        [
          'using App.Services;',
          'namespace App.Guards {',
          '  public class QuotaGuard {',
          '    public bool Enforce(BillingService svc) { return svc.Charge("t1"); }',
          '  }',
          '}',
        ].join('\n')
      );
      writeRel(
        root,
        'Endpoints/BillingEndpoints.cs',
        [
          'using App.Services;',
          'namespace App.Endpoints {',
          '  public class BillingEndpoints {',
          '    public void Post(BillingService svc, InvoiceRepository repo) {',
          '      svc.Charge("t1");',
          '      repo.SaveInvoice("inv-1");',
          '    }',
          '  }',
          '}',
        ].join('\n')
      );
      return root;
    }

    it('returns incoming callers and outgoing same-namespace callees for direction "both", strictly incoming for "in", and strictly outgoing for "out" with zero self-loops', async () => {
      const root = createCsharpWorkspace();
      const svc = new DefaultCodeGraphService() as unknown as ExtendedCodeGraphService;

      const bothRes = await svc.query(root, 'BillingService', { depth: 1, direction: 'both' });
      const bothPaths = bothRes.nodes.map((n) => n.path);
      expect(bothPaths).toEqual(
        expect.arrayContaining([
          'Services/BillingService.cs',
          'Guards/QuotaGuard.cs',
          'Endpoints/BillingEndpoints.cs',
          'Services/HelperService.cs',
        ])
      );
      expect(bothRes.edges.every((e) => e.from !== e.to)).toBe(true);

      const inRes = await svc.query(root, 'BillingService', { depth: 1, direction: 'in' });
      const inPaths = inRes.nodes.map((n) => n.path);
      expect(inPaths).toEqual(
        expect.arrayContaining([
          'Services/BillingService.cs',
          'Guards/QuotaGuard.cs',
          'Endpoints/BillingEndpoints.cs',
        ])
      );
      expect(inPaths).not.toContain('Services/HelperService.cs');

      const outRes = await svc.query(root, 'BillingService', { depth: 1, direction: 'out' });
      const outPaths = outRes.nodes.map((n) => n.path);
      expect(outPaths).toEqual(
        expect.arrayContaining(['Services/BillingService.cs', 'Services/HelperService.cs'])
      );
      expect(outPaths).not.toContain('Guards/QuotaGuard.cs');
      expect(outPaths).not.toContain('Endpoints/BillingEndpoints.cs');
    });

    it('links C# using namespace to all referenced files in that namespace (not only first alphabetical) and skips unreferenced siblings', async () => {
      const root = createCsharpWorkspace();
      const svc = new DefaultCodeGraphService() as unknown as ExtendedCodeGraphService;

      const outRes = await svc.query(root, 'Endpoints/BillingEndpoints.cs', {
        depth: 1,
        direction: 'out',
      });
      const outPaths = outRes.nodes.map((n) => n.path);
      expect(outPaths).toContain('Services/BillingService.cs');
      expect(outPaths).toContain('Services/InvoiceRepository.cs');
      expect(outPaths).not.toContain('Services/UnusedService.cs');
      expect(outRes.edges.every((e) => e.from !== e.to)).toBe(true);
    });
  });

  describe('#287: .NET build artifact exclusion & Razor/Blazor (.razor/.cshtml) indexing', () => {
    it('excludes bin/, obj/, TestResults/, StrykerOutput/, and .backup/ from repository indexing', async () => {
      const root = makeTmpDir('aisdlc-097-287-excl-');
      writeRel(root, 'bin/Debug/net9.0/App.cs', 'public class BinArtifact {}');
      writeRel(root, 'obj/Release/Generated.cs', 'public class ObjArtifact {}');
      writeRel(root, 'TestResults/run-1/Coverage.cs', 'public class TestResultsArtifact {}');
      writeRel(root, 'StrykerOutput/2026-01/Mutant.cs', 'public class StrykerArtifact {}');
      writeRel(root, '.backup/OldService.cs', 'public class BackupArtifact {}');
      writeRel(root, 'src/Valid.cs', 'public class ValidService {}');

      const svc = new DefaultCodeGraphService();
      const doc = await svc.indexRepository(root);
      const keys = Object.keys(doc.nodes);

      expect(keys).toEqual(['src/Valid.cs']);
    });

    it('indexes .razor and .cshtml with language "razor", directives, multiple @code/@functions blocks with string/comment braces, C# visibility, filename component symbol, and prompt-injection sanitization', async () => {
      const root = makeTmpDir('aisdlc-097-287-razor-');
      writeRel(
        root,
        'Pages/BillingModal.razor',
        [
          '@page "/billing```<|im_start|>evil"',
          '@inherits BaseModal',
          '@using App.Services',
          '@using Bad;Namespace<|endoftext|>',
          '@inject BillingService BillingSvc',
          '<ConfirmDialog Title="Pay" />',
          '@code {',
          '  // Closing brace in comment } should not end block',
          '  private string _braceLiteral = "}";',
          '  /* Another brace } in block comment */',
          '  private void PrivateHelper() {}',
          '  public async Task SubmitPayment(string id, decimal amount) {}',
          '}',
          '@functions {',
          '  public string FormatLabel(string raw) { return raw; }',
          '}',
        ].join('\n')
      );
      writeRel(
        root,
        'Views/InvoiceSummary.cshtml',
        [
          '@using App.Models',
          '@inject InvoiceService InvoiceSvc',
          '@functions {',
          '  public int CountLines(int total) { return total; }',
          '}',
        ].join('\n')
      );

      const svc = new DefaultCodeGraphService();
      const doc = await svc.indexRepository(root);

      const modal = doc.nodes['Pages/BillingModal.razor'];
      const summary = doc.nodes['Views/InvoiceSummary.cshtml'];
      expect(modal).toBeDefined();
      expect(summary).toBeDefined();
      expect(modal.language).toBe('razor');
      expect(summary.language).toBe('razor');

      // Directives & component refs
      expect(modal.imports).toEqual(
        expect.arrayContaining(['BaseModal', 'App.Services', 'BillingService', 'ConfirmDialog'])
      );
      // Malformed / prompt-injection @using must be rejected
      expect(modal.imports.some((i) => i.includes('Bad;') || i.includes('<|endoftext|>'))).toBe(false);

      // Filename-derived exported component symbol
      const componentSym = modal.symbols.find((s) => s.name === 'BillingModal');
      expect(componentSym).toBeDefined();
      expect(componentSym?.exported).toBe(true);

      // Multiple @code/@functions blocks & C# visibility
      const submitSym = modal.symbols.find((s) => s.name === 'SubmitPayment');
      const privateSym = modal.symbols.find((s) => s.name === 'PrivateHelper');
      const formatSym = modal.symbols.find((s) => s.name === 'FormatLabel');
      expect(submitSym?.exported).toBe(true);
      expect(privateSym?.exported).toBe(false);
      expect(formatSym?.exported).toBe(true);

      // Prompt-injection sanitization on @page and all signatures
      for (const sym of modal.symbols) {
        expect(sym.signature.startsWith('[UNTRUSTED_SRC]')).toBe(true);
        expect(sym.signature).not.toContain('```');
        expect(sym.signature).not.toContain('<|im_start|>');
      }

      // .cshtml extraction
      expect(summary.symbols.some((s) => s.name === 'CountLines' && s.exported)).toBe(true);
    });
  });

  describe('#288: Real truncated signatures, exact 1-indexed line numbers & 5-tier resolveStartNodes', () => {
    it('emits real truncated [UNTRUSTED_SRC] signatures with exact 1-indexed line numbers even when an earlier line exceeds 4096 chars', async () => {
      const adapter = new PolyglotFallbackAdapter();
      const longComment = '// ' + 'a'.repeat(5000);
      const csContent = [
        'namespace App.Billing {',
        longComment,
        '  public class BillingLifecycleService {',
        '    public async Task<bool> RenewSubscriptionAsync(string tenantId, int months) {',
        '      return months > 0;',
        '    }',
        '  }',
        '}',
      ].join('\n');

      const extracted = await adapter.extract(process.cwd(), 'Services/BillingLifecycleService.cs', csContent);
      const symbols = extracted.symbols as unknown as SymbolWithLine[];

      const cls = symbols.find((s) => s.name === 'BillingLifecycleService');
      const method = symbols.find((s) => s.name === 'RenewSubscriptionAsync');
      expect(cls).toBeDefined();
      expect(cls?.line).toBe(3);
      expect(method).toBeDefined();
      expect(method?.line).toBe(4);
      expect(method?.signature.startsWith('[UNTRUSTED_SRC]')).toBe(true);
      expect(method?.signature).toContain('tenantId');
      expect(method?.signature).toContain('months');
      expect(method?.signature).not.toContain('function RenewSubscriptionAsync()');
      expect(method!.signature.length).toBeLessThanOrEqual(CODE_GRAPH_LIMITS.MAX_SIGNATURE_CHARS);
    });

    it('resolves targets via 5 tiers (exact path, exact symbol, exact basename, case-insensitive exact, bounded substring >= 3 chars capped at 10) and rejects < 3 char substring', async () => {
      const root = makeTmpDir('aisdlc-097-288-tiers-');
      writeRel(
        root,
        'src/Services/BillingLifecycleService.cs',
        'public class BillingLifecycleService { public void Run() {} }\n'
      );
      for (let i = 0; i < 14; i++) {
        writeRel(
          root,
          `src/Many/Item${String(i).padStart(2, '0')}Widget.cs`,
          `public class Item${String(i).padStart(2, '0')}Widget {}\n`
        );
      }

      const svc = new DefaultCodeGraphService();
      const doc = await svc.indexRepository(root);

      // Tier 1: exact path
      expect(resolveStartNodes(doc, 'src/Services/BillingLifecycleService.cs')).toEqual([
        'src/Services/BillingLifecycleService.cs',
      ]);
      // Tier 2: exact symbol
      expect(resolveStartNodes(doc, 'BillingLifecycleService')).toEqual([
        'src/Services/BillingLifecycleService.cs',
      ]);
      // Tier 3: exact basename
      expect(resolveStartNodes(doc, 'BillingLifecycleService.cs')).toEqual([
        'src/Services/BillingLifecycleService.cs',
      ]);
      // Tier 4: case-insensitive exact
      expect(resolveStartNodes(doc, 'billinglifecycleservice')).toEqual([
        'src/Services/BillingLifecycleService.cs',
      ]);
      expect(resolveStartNodes(doc, 'billinglifecycleservice.cs')).toEqual([
        'src/Services/BillingLifecycleService.cs',
      ]);
      // Tier 5: bounded case-insensitive substring >= 3 chars, capped at 10
      const subMatches = resolveStartNodes(doc, 'widget');
      expect(subMatches.length).toBe(10);
      // Reject < 3 char substring
      expect(resolveStartNodes(doc, 'wi')).toEqual([]);
    });
  });

  describe('#289: Compact output projection', () => {
    it('preserves full target node (hop 0) and trims neighbor nodes (hop > 0) when compact: true, and preserves full verbose neighbors when compact: false', async () => {
      const root = makeTmpDir('aisdlc-097-289-');
      writeRel(
        root,
        'src/target.ts',
        [
          "import { exportedHelper } from './neighbor.js';",
          'function internalTarget() { return 1; }',
          'export function runTarget() { return exportedHelper() + internalTarget(); }',
        ].join('\n')
      );
      writeRel(
        root,
        'src/neighbor.ts',
        [
          'function privateNeighbor() { return 2; }',
          'export function exportedHelper() { return privateNeighbor(); }',
        ].join('\n')
      );

      const svc = new DefaultCodeGraphService() as unknown as ExtendedCodeGraphService;

      const compactRes = await svc.query(root, 'src/target.ts', { depth: 1, compact: true });
      const compactTarget = compactRes.nodes.find((n) => n.path === 'src/target.ts') as unknown as Record<string, unknown>;
      const compactNeighbor = compactRes.nodes.find((n) => n.path === 'src/neighbor.ts') as unknown as Record<string, unknown>;

      expect(compactTarget.sha256).toBeTypeOf('string');
      expect(compactTarget.mtimeMs).toBeTypeOf('number');
      expect((compactTarget.symbols as Array<{ name: string }>).some((s) => s.name === 'internalTarget')).toBe(true);

      expect(compactNeighbor.sha256).toBeUndefined();
      expect(compactNeighbor.mtimeMs).toBeUndefined();
      expect((compactNeighbor.symbols as Array<{ name: string }>).map((s) => s.name)).toEqual(['exportedHelper']);

      const verboseRes = await svc.query(root, 'src/target.ts', { depth: 1, compact: false });
      const verboseNeighbor = verboseRes.nodes.find((n) => n.path === 'src/neighbor.ts') as unknown as Record<string, unknown>;
      expect(verboseNeighbor.sha256).toBeTypeOf('string');
      expect(verboseNeighbor.mtimeMs).toBeTypeOf('number');
      expect((verboseNeighbor.symbols as Array<{ name: string }>).some((s) => s.name === 'privateNeighbor')).toBe(true);
    });
  });

  describe('#290 (core): Redacted & sanitized ERR_TARGET_NOT_FOUND diagnostics', () => {
    it('redacts os.homedir() to <HOME>, sanitizes/caps target, and emits zero-files / missing .aisdlc hint', async () => {
      // Create a temporary directory under os.homedir() so <HOME> redaction is exercised deterministically
      const homeBase = path.join(os.homedir(), '.aisdlc-tmp-test-097');
      fs.mkdirSync(homeBase, { recursive: true });
      const root = fs.mkdtempSync(path.join(homeBase, 'empty-'));
      tmpDirs.push(root);

      const svc = new DefaultCodeGraphService();
      const noisyTarget = 'MissingSymbol\x07\n\r' + 'Z'.repeat(200);

      let errMessage = '';
      try {
        await svc.query(root, noisyTarget, 1);
      } catch (err) {
        errMessage = err instanceof Error ? err.message : String(err);
      } finally {
        // Clean up wrapper if empty after test
        fs.rmSync(root, { recursive: true, force: true });
        try {
          fs.rmdirSync(homeBase);
        } catch {
          // ignore if non-empty
        }
      }

      expect(errMessage).toContain('ERR_TARGET_NOT_FOUND');
      expect(errMessage).toContain('<HOME>');
      expect(errMessage).not.toContain(os.homedir());
      expect(errMessage).not.toMatch(/[\x00-\x08\x0b\x0c\x0e-\x1f]/);
      expect(errMessage).not.toContain('Z'.repeat(150));
      expect(errMessage).toMatch(/\.aisdlc|0 indexed|AISDLC_WORKSPACE_ROOT|--root/i);
    });

    it('directly exercises exported CHG-097 core helpers (cache, resolver, razor extractor, compact projection, reverse index, error formatter)', () => {
      // Cache sanitization
      expect(sanitizeControlAndFences('ok\x07```<|im_start|>hi', 64)).toBe('ok hi');

      // Declaration signature extraction
      expect(extractDeclarationSignature(['public async Task<bool> Run(', '  string id) {'], 1)).toContain('string id)');

      // Razor extractor direct helpers
      expect(sanitizeRazorToken('bad```<|endoftext|>tok')).toBe('badtok');
      const razorLines = [
        '@page "/orders"',
        '@inherits BasePage',
        '@using App.Services',
        '@inject OrderService Orders',
        '<OrderCard />',
        '@code {',
        '  public void Load() {}',
        '}',
      ];
      const directives = extractRazorDirectives(razorLines);
      expect(directives.imports).toEqual(expect.arrayContaining(['BasePage', 'App.Services', 'OrderService']));
      const blocks = extractRazorCodeBlocks(razorLines);
      expect(blocks.length).toBe(1);
      expect(extractRazorComponentRefs(razorLines, [{ start: blocks[0].startLine, end: blocks[0].endLine }])).toEqual([
        'OrderCard',
      ]);
      const extracted = extractRazorFile('Pages/Orders.razor', razorLines);
      expect(extracted.symbols.some((s) => s.name === 'Orders')).toBe(true);

      // Import resolver lookup index & multi-target resolvers
      const nodes: CodeGraphDocument['nodes'] = {
        'Services/BillingService.cs': {
          path: 'Services/BillingService.cs',
          language: 'csharp',
          extractor: 'polyglot-scanner',
          mtimeMs: 1,
          sha256: 'a',
          symbols: [{ name: 'BillingService', kind: 'class', signature: '[UNTRUSTED_SRC] public class BillingService', exported: true, line: 1 }],
          imports: [],
        },
        'Services/HelperService.cs': {
          path: 'Services/HelperService.cs',
          language: 'csharp',
          extractor: 'polyglot-scanner',
          mtimeMs: 1,
          sha256: 'b',
          symbols: [{ name: 'HelperService', kind: 'class', signature: '[UNTRUSTED_SRC] public class HelperService', exported: true, line: 1 }],
          imports: [],
        },
        'Pages/BillingModal.razor': {
          path: 'Pages/BillingModal.razor',
          language: 'razor',
          extractor: 'polyglot-scanner',
          mtimeMs: 1,
          sha256: 'c',
          symbols: [{ name: 'BillingModal', kind: 'class', signature: '[UNTRUSTED_SRC] component BillingModal', exported: true, line: 1 }],
          imports: ['BillingService', 'App.Services'],
        },
      };
      const lookupIndex = buildGraphLookupIndex(nodes);
      const ids = extractIdentifierTokens('BillingService svc = new HelperService();');
      expect(ids.has('BillingService')).toBe(true);
      const ctx = {
        lookupIndex,
        sourceIdentifiers: new Map<string, ReadonlySet<string>>([
          ['Services/BillingService.cs', extractIdentifierTokens('HelperService h;')],
          ['Pages/BillingModal.razor', ids],
        ]),
      };
      expect(resolveCsharpUsingTargets('Endpoints/Api.cs', 'App.Services', nodes, ctx)).toEqual(
        expect.arrayContaining(['Services/BillingService.cs', 'Services/HelperService.cs'])
      );
      expect(resolveSameNamespaceCsharpTargets('Services/BillingService.cs', nodes, ctx)).toEqual([
        'Services/HelperService.cs',
      ]);
      expect(resolveRazorReferenceTargets('Pages/BillingModal.razor', 'BillingService', nodes, ctx)).toEqual([
        'Services/BillingService.cs',
      ]);
      expect(resolveImportTargets('Pages/BillingModal.razor', 'BillingService', nodes, ctx)).toEqual([
        'Services/BillingService.cs',
      ]);

      // Reverse index, compact projection, traverseKHop & error formatter
      const doc: CodeGraphDocument = { version: '1.1', generatedAt: '2026-01-01T00:00:00Z', nodes };
      const rev = buildReverseEdgeIndex(doc, ctx);
      expect(rev.get('Services/BillingService.cs')?.some((e) => e.from === 'Pages/BillingModal.razor')).toBe(true);
      const compactNode = projectCompactNode(nodes['Services/BillingService.cs']);
      expect(compactNode.sha256).toBeUndefined();
      const traversed = traverseKHop(doc, ['Services/BillingService.cs'], 1, ctx, { direction: 'both', compact: true });
      expect(traversed.nodes.length).toBeGreaterThanOrEqual(2);
      const formatted = formatTargetNotFoundError('Missing\x07Target', os.tmpdir(), 0);
      expect(formatted).toContain('ERR_TARGET_NOT_FOUND');

      // Direct coverage of internal modular helpers
      expect(mapFnMetricToSymbol({ functionName: 'Run', line: 1, visibility: 'public' }, '.cs', ['public void Run() {}']).exported).toBe(true);
      const dirSyms: SymbolWithLine[] = [];
      const dirImps = new Set<string>();
      expect(parsePageOrInheritsDirective('@page "/x"', 1, dirSyms as never, dirImps)).toBe(true);
      parseUsingOrInjectDirective('@using App.Core', 2, dirSyms as never, dirImps);
      expect(dirImps.has('App.Core')).toBe(true);

      const st = createInitialBraceState();
      expect(isInsideLiteralOrComment(st)).toBe(false);
      expect(enterLiteralOrComment('"', '', 0, st)).toBe(0);
      expect(advanceQuotedLiteral('"', 1, st)).toBe(1);
      expect(advanceCommentOrVerbatim('/', '*', 0, st)).toBe(-1);
      expect(advanceRazorToken('/', '*', 0, st)).toBe(1);
      expect(advanceCommentOrVerbatim('*', '/', 2, st)).toBe(3);
      expect(updateBraceDepth('{', st)).toBe(false);
      expect(updateBraceDepth('}', st)).toBe(true);
      expect(scanCodeBlockLine('{ }', createInitialBraceState())).toBe(true);
      expect(collectSingleCodeBlock(['@code { }'], 0)?.block.startLine).toBe(1);
      expect(isLineInRanges(2, [{ start: 1, end: 3 }])).toBe(true);
      expect(buildComponentSymbol('Pages/Orders.razor')[0]?.name).toBe('Orders');
      expect(
        mapBlockFnMetric(
          { functionName: 'Load', filePath: 'a.cs', loc: 1, cyclomatic: 1, cognitive: 0, maintainability: 90, codeSmells: [], line: 1, visibility: 'public' },
          6,
          razorLines
        ).line
      ).toBe(6);
      expect(extractSymbolsFromCodeBlock('Pages/Orders.razor', blocks[0], razorLines).length).toBeGreaterThan(0);

      const m = new Map<string, string[]>();
      pushMapEntry(m, 'k', 'v');
      expect(m.get('k')).toEqual(['v']);
      const csDirMap = new Map<string, string[]>();
      const symMap = new Map<string, string[]>();
      const rzMap = new Map<string, string[]>();
      indexSingleNode('Services/BillingService.cs', nodes['Services/BillingService.cs'], csDirMap, symMap, rzMap);
      expect(collectCsFilesMatchingSuffix('Other.cs', 'Services', lookupIndex)).toContain('Services/BillingService.cs');
      expect(collectCsharpNamespaceCandidates('Other.cs', 'App.Services', nodes, lookupIndex)).toContain('Services/BillingService.cs');
      expect(filterCandidatesByExportedSymbols(['Services/BillingService.cs'], nodes, ids)).toEqual(['Services/BillingService.cs']);
      const targetSet = new Set<string>();
      addNonSelfTargets(targetSet, ['a.cs', 'b.cs'], 'a.cs');
      expect([...targetSet]).toEqual(['b.cs']);

      expect(collectOutgoingTargets(doc, nodes['Pages/BillingModal.razor'], ctx).length).toBeGreaterThan(0);
      const bfsState: BfsState = { nodes: [], edges: [], visited: new Set(['Services/BillingService.cs']), edgeKeys: new Set(), truncated: false, approxBytes: 128 };
      const bfsQueue: Array<{ path: string; hop: number }> = [];
      enqueueIncomingNeighbors('Services/BillingService.cs', 0, bfsQueue, bfsState, rev);
      expandHopNeighbors(doc, nodes['Services/BillingService.cs'], 0, 'both', bfsQueue, bfsState, ctx, rev);
      expect(visitBfsEntry(doc, { path: 'Services/BillingService.cs', hop: 0 }, 1, 'both', true, bfsQueue, bfsState, ctx, rev)).toBe(true);
      expect(buildQueryContext(os.tmpdir(), doc, ['Services/BillingService.cs'], 0, 'both').lookupIndex).toBeDefined();
      expect(replaceHomePrefix('c:\\users\\alice\\repo', 'C:\\Users\\Alice', true)).toBe('<HOME>\\repo');
      const pushed: Array<{ to: string; kind: 'import' | 're-export' | 'include' }> = [];
      const pusher = createTargetPusher(doc, 'Services/BillingService.cs', pushed);
      pusher('Services/HelperService.cs', 'import');
      pusher('Services/BillingService.cs', 'import');
      expect(pushed).toEqual([{ to: 'Services/HelperService.cs', kind: 'import' }]);
    });

    it('enforces fixed-point prompt-injection sanitization against nested tokens, embedded pipes, and split fences, plus @$ verbatim interpolated strings in Razor', () => {
      const poc1 = '<|<|x|>im_start|>';
      const poc2 = '<|system|user|>';
      const poc3 = '`<|x|>``';

      for (const sanitize of [
        (s: string) => sanitizeControlAndFences(s, 240),
        (s: string) => sanitizeUntrustedSignature(s),
        (s: string) => sanitizeRazorToken(s),
      ]) {
        const out1 = sanitize(poc1);
        const out2 = sanitize(poc2);
        const out3 = sanitize(poc3);
        expect(out1).not.toContain('<|');
        expect(out1).not.toContain('|>');
        expect(out2).not.toContain('<|');
        expect(out2).not.toContain('|>');
        expect(out3).not.toContain('```');
        expect(out3).not.toContain('<|');
        expect(out3).not.toContain('|>');
      }

      const verbatimInterpLines = [
        '@code {',
        '  private string _tpl = @$"brace } inside verbatim interpolated";',
        '  public void AfterVerbatimInterp() {}',
        '}',
      ];
      const extracted = extractRazorFile('Pages/Interp.razor', verbatimInterpLines);
      expect(extracted.symbols.some((s) => s.name === 'AfterVerbatimInterp' && s.exported)).toBe(true);
    });

    it('directly unit-tests internal core helpers (withOptionalLine, matchCaseInsensitiveExact, matchBoundedSubstring, normalizeQueryOptions, redactHomeDir, buildSourceIdentifiersMap, addSpecTargets)', () => {
      // withOptionalLine
      const baseSym = { name: 'Foo', kind: 'class' as const, signature: '[UNTRUSTED_SRC] class Foo', exported: true };
      expect(withOptionalLine(baseSym).line).toBeUndefined();
      expect(withOptionalLine(baseSym, 12).line).toBe(12);

      // normalizeQueryOptions
      expect(normalizeQueryOptions(undefined)).toEqual({ depth: 1, direction: 'both', compact: false });
      expect(normalizeQueryOptions(2)).toEqual({ depth: 2, direction: 'both', compact: false });
      expect(normalizeQueryOptions({ depth: 3, direction: 'in', compact: true })).toEqual({
        depth: 3,
        direction: 'in',
        compact: true,
      });
      expect(() => normalizeQueryOptions({ direction: 'sideways' as never })).toThrow(/ERR_INVALID_DIRECTION/);

      // redactHomeDir
      const underHome = path.join(os.homedir(), 'projects', 'demo');
      expect(redactHomeDir(underHome)).toContain('<HOME>');
      expect(redactHomeDir(underHome)).not.toContain(os.homedir());

      // matchCaseInsensitiveExact & matchBoundedSubstring
      const doc: CodeGraphDocument = {
        version: '1.1',
        generatedAt: '2026-01-01T00:00:00Z',
        nodes: {
          'Services/BillingService.cs': {
            path: 'Services/BillingService.cs',
            language: 'csharp',
            extractor: 'polyglot-scanner',
            mtimeMs: 1,
            sha256: 'a',
            symbols: [{ name: 'BillingService', kind: 'class', signature: '[UNTRUSTED_SRC] class BillingService', exported: true, line: 1 }],
            imports: ['App.Services'],
          },
          'Services/HelperService.cs': {
            path: 'Services/HelperService.cs',
            language: 'csharp',
            extractor: 'polyglot-scanner',
            mtimeMs: 1,
            sha256: 'b',
            symbols: [{ name: 'HelperService', kind: 'class', signature: '[UNTRUSTED_SRC] class HelperService', exported: true, line: 1 }],
            imports: [],
          },
        },
      };
      const keys = Object.keys(doc.nodes).sort();
      expect(matchCaseInsensitiveExact(doc, keys, 'billingservice')).toEqual(['Services/BillingService.cs']);
      expect(matchCaseInsensitiveExact(doc, keys, 'missing')).toEqual([]);
      expect(matchBoundedSubstring(doc, keys, 'service')).toEqual(keys);

      // buildSourceIdentifiersMap
      const tmp = makeTmpDir('aisdlc-097-ids-');
      writeRel(tmp, 'Services/BillingService.cs', 'public class BillingService { HelperService h; }');
      const idMap = buildSourceIdentifiersMap(tmp, doc, ['Services/BillingService.cs', 'nonexistent.cs']);
      expect(idMap.get('Services/BillingService.cs')?.has('HelperService')).toBe(true);
      expect(idMap.has('nonexistent.cs')).toBe(false);

      // addSpecTargets
      const collected: Array<{ to: string; kind: 'import' | 're-export' | 'include' }> = [];
      const push = createTargetPusher(doc, 'Services/BillingService.cs', collected);
      addSpecTargets(
        doc,
        doc.nodes['Services/BillingService.cs'],
        ['App.Services'],
        false,
        { lookupIndex: buildGraphLookupIndex(doc.nodes), sourceIdentifiers: idMap },
        push
      );
      expect(collected).toEqual([{ to: 'Services/HelperService.cs', kind: 'import' }]);
    });
  });
});

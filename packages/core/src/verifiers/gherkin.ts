/**
 * AI-SDLC: Automated Gherkin to Cucumber (.feature) Extraction & Compilation Engine
 */

import * as fs from 'fs';
import * as path from 'path';
import {
  ExtractedFeature,
  GherkinExtractionOptions,
  GherkinExtractionResult,
  GherkinScaffoldLanguage,
  GherkinStepLanguageMismatch,
  GherkinSyncCheckResult,
  StepBindingDiagnostic,
  StepVerifierLanguage,
} from '../types/index.js';
import { canonicalSort, walkMdFiles } from '../utils/fs.js';
import { parseSafeYamlFrontmatter } from '../pdac/yaml-frontmatter.js';
import { isLegacySddChangeRel, LEGACY_PDAC_V5_COMPILED_IDS } from '../pdac/v5-ratchet.js';
import {
  LifecycleStateInput,
  LifecycleTransitionInput,
  assertConfinedOutputPath,
  compileLifecycleSneakPathFeature,
  compileStructuredBehaviourFeature,
} from './gherkin-compiler.js';
import { resolveFeatureTargetLanguages } from './gherkin-language-resolver.js';
import { GHERKIN_GENERATOR_SPECS } from './gherkin-scaffold.js';
import { verifyFeatureStepBindings } from './gherkin-step-verifier.js';

export const LEGACY_PRE_084_FENCED_STEP_IDS: ReadonlySet<string> = new Set([
  'FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY',
  'FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE',
  'FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS',
  'FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS',
  'FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET',
  'PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION',
  'SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING',
  'SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD',
  'SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT',
  'SPEC-CHG-083-PDAC-V03-CORE',
  'UC-083-PDAC-V03-CORE',
]);

export interface MarkdownFrontmatter {
  id?: string;
  version?: string;
  'cucumber-feature-file'?: string;
  [key: string]: string | undefined;
}

interface ResolvedFeatureSpec {
  id: string;
  customTarget?: string;
  content: string;
  scenarioCount: number;
  sourceKind: 'structured-behaviour' | 'domain-lifecycle' | 'fenced';
}

export function parseMarkdownFrontmatter(content: string): {
  frontmatter: MarkdownFrontmatter;
  body: string;
} {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return { frontmatter: {}, body: content };
  const parsed = parseSafeYamlFrontmatter(content);
  const frontmatter: MarkdownFrontmatter = {};
  if (parsed.ok && parsed.data) {
    for (const [key, val] of Object.entries(parsed.data)) {
      if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
        frontmatter[key] = String(val);
      }
    }
  }
  return { frontmatter, body: content.substring(match[0].length) };
}

export function extractGherkinBlock(body: string): string[] {
  const gherkinRegex = /```gherkin\r?\n([\s\S]*?)\r?\n```/g;
  const blocks: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = gherkinRegex.exec(body)) !== null) {
    blocks.push(match[1].trim());
  }
  return blocks;
}

export function resolveTargetFiles(rootDir: string, targetPath?: string): string[] {
  if (targetPath) {
    const fullTarget = path.isAbsolute(targetPath) ? targetPath : path.join(rootDir, targetPath);
    if (!fs.existsSync(fullTarget)) return [];
    return fs.statSync(fullTarget).isDirectory() ? walkMdFiles(fullTarget) : [fullTarget];
  }
  const searchDirs = [
    path.join(rootDir, 'product'),
    path.join(rootDir, 'security'),
    path.join(rootDir, 'privacy'),
    path.join(rootDir, 'specs'),
    path.join(rootDir, 'examples', 'product'),
    path.join(rootDir, 'examples', 'security'),
    path.join(rootDir, 'examples', 'privacy'),
    path.join(rootDir, 'examples', 'specs'),
  ];
  return searchDirs.filter((d) => fs.existsSync(d)).flatMap((d) => walkMdFiles(d));
}

export function isSafeWithinRoot(rootDir: string, candidate: string): boolean {
  const resolvedRoot = path.resolve(rootDir);
  const resolved = path.resolve(candidate);
  const rel = path.relative(resolvedRoot, resolved);
  return !rel.startsWith('..') && !path.isAbsolute(rel) && (resolved === resolvedRoot || resolved.startsWith(resolvedRoot + path.sep));
}

export function resolveCustomFeatureTarget(rootDir: string, customTarget: string): string {
  const resolved = path.resolve(rootDir, customTarget);
  if (!isSafeWithinRoot(rootDir, resolved)) {
    throw new Error(`ERR_PATH_TRAVERSAL_DETECTED: cucumber-feature-file '${customTarget}' escapes rootDir`);
  }
  return resolved;
}

export function resolveFeatureFilePath(
  rootDir: string,
  filePath: string,
  id: string,
  customTarget?: string
): string {
  if (customTarget) return resolveCustomFeatureTarget(rootDir, customTarget);
  const baseDir = path.join(rootDir, 'tests', 'features');
  const name = `${id.toLowerCase()}.feature`;
  for (const sub of ['security', 'privacy', '']) {
    const candidate = path.join(baseDir, sub, name);
    if (fs.existsSync(candidate)) return candidate;
  }
  const relPath = path.relative(path.resolve(rootDir), path.resolve(filePath)).replace(/\\/g, '/');
  const subDir = relPath.includes('security') ? 'security' : relPath.includes('privacy') ? 'privacy' : '';
  return path.join(baseDir, subDir, name);
}

export function buildFeatureFileContent(
  rootDir: string,
  filePath: string,
  id: string,
  version: string | undefined,
  gherkinBlocks: string[]
): string {
  const banner = [
    `# ==============================================================================`,
    `# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)`,
    `# Origen: ${path.relative(rootDir, filePath).replace(/\\/g, '/')}`,
    `# ID Requerimiento: ${id}`,
    `# Versión: ${version || '1.0.0'}`,
    `# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.`,
    `# ==============================================================================`,
    '',
    '',
  ].join('\n');
  return banner + gherkinBlocks.join('\n\n') + '\n';
}

export function countScenarios(gherkinBlocks: string[]): number {
  let count = 0;
  for (const block of gherkinBlocks) {
    const matches = block.match(/\b(Scenario|Escenario|Scenario Outline|Esquema del escenario):/g);
    if (matches) count += matches.length;
  }
  return count;
}

export function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item));
}

export function compileSbFromFrontmatter(
  data: Record<string, unknown>,
  id: string,
  body: string,
  sourceRelPath: string
): ResolvedFeatureSpec {
  const compiled = compileStructuredBehaviourFeature({
    id,
    title: typeof data.title === 'string' ? data.title : id,
    body,
    illustrates: asStringArray(data.illustrates),
    given: asStringArray(data.given),
    when: typeof data.when === 'string' ? data.when : '',
    then: asStringArray(data.then),
    sourceRelPath,
  });
  return {
    id,
    customTarget: typeof data['cucumber-feature-file'] === 'string' ? data['cucumber-feature-file'] : undefined,
    content: compiled.content,
    scenarioCount: compiled.scenarioCount,
    sourceKind: 'structured-behaviour',
  };
}

export function compileLcFromFrontmatter(
  data: Record<string, unknown>,
  id: string,
  body: string,
  sourceRelPath: string
): ResolvedFeatureSpec | null {
  const compiled = compileLifecycleSneakPathFeature({
    id,
    title: typeof data.title === 'string' ? data.title : id,
    status: typeof data.status === 'string' ? data.status : 'draft',
    body,
    states: Array.isArray(data.states) ? (data.states as LifecycleStateInput[]) : [],
    transitions: Array.isArray(data.transitions) ? (data.transitions as LifecycleTransitionInput[]) : [],
    sourceRelPath,
  });
  if (!compiled) return null;
  const customTarget = typeof data['cucumber-feature-file'] === 'string' ? data['cucumber-feature-file'] : undefined;
  return { id, customTarget, content: compiled.content, scenarioCount: compiled.scenarioCount, sourceKind: 'domain-lifecycle' };
}

export function buildFencedFeatureSpec(
  rootDir: string,
  filePath: string,
  id: string,
  frontmatter: MarkdownFrontmatter,
  body: string
): ResolvedFeatureSpec | null {
  const gherkinBlocks = extractGherkinBlock(body);
  if (gherkinBlocks.length === 0) return null;
  return {
    id,
    customTarget: frontmatter['cucumber-feature-file'],
    content: buildFeatureFileContent(rootDir, filePath, id, frontmatter.version, gherkinBlocks),
    scenarioCount: countScenarios(gherkinBlocks),
    sourceKind: 'fenced',
  };
}

export function resolveFeatureSpecFromFile(rootDir: string, filePath: string): ResolvedFeatureSpec | null {
  const content = fs.readFileSync(filePath, 'utf-8');
  const parsed = parseSafeYamlFrontmatter(content);
  const { frontmatter, body } = parseMarkdownFrontmatter(content);
  const relSource = path.relative(rootDir, filePath).replace(/\\/g, '/');
  const data = parsed.ok && parsed.data ? parsed.data : {};
  const id = (typeof data.id === 'string' && data.id) || frontmatter.id || path.basename(filePath, path.extname(filePath));

  if (data.type === 'structured-behaviour') return compileSbFromFrontmatter(data, id, body, relSource);
  if (data.type === 'domain-lifecycle') return compileLcFromFrontmatter(data, id, body, relSource);
  return buildFencedFeatureSpec(rootDir, filePath, id, frontmatter, body);
}

export function writeExtractedFeatureFile(rootDir: string, filePath: string, resolved: ResolvedFeatureSpec): ExtractedFeature {
  const resolvedRoot = path.resolve(rootDir);
  const rawTarget = resolveFeatureFilePath(rootDir, filePath, resolved.id, resolved.customTarget);
  const targetPath = assertConfinedOutputPath(resolvedRoot, path.resolve(rawTarget));
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, resolved.content, 'utf-8');
  return {
    sourceFile: path.relative(resolvedRoot, path.resolve(filePath)).replace(/\\/g, '/'),
    outputFile: path.relative(resolvedRoot, targetPath).replace(/\\/g, '/'),
    featureName: resolved.id,
    scenarioCount: resolved.scenarioCount,
  };
}

export function extractGherkinFeatures(
  options: GherkinExtractionOptions = {}
): GherkinExtractionResult {
  const rootDir = options.rootDir || process.cwd();
  const features: ExtractedFeature[] = [];
  const compilerErrors: string[] = [];
  let totalScenarios = 0;

  for (const filePath of resolveTargetFiles(rootDir, options.targetPath)) {
    const relSource = path.relative(rootDir, filePath).replace(/\\/g, '/');
    try {
      const resolved = resolveFeatureSpecFromFile(rootDir, filePath);
      if (!resolved) continue;
      totalScenarios += resolved.scenarioCount;
      features.push(writeExtractedFeatureFile(rootDir, filePath, resolved));
    } catch (err) {
      compilerErrors.push(`${relSource}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return { success: compilerErrors.length === 0, features, totalScenarios, compilerErrors };
}

export function walkFeatureFiles(dir: string, fileList: string[] = []): string[] {
  if (!fs.existsSync(dir)) return fileList;
  for (const entry of fs.readdirSync(dir).sort(canonicalSort)) {
    const fullPath = path.join(dir, entry);
    const stat = fs.lstatSync(fullPath);
    if (stat.isSymbolicLink()) {
      if (entry.endsWith('.feature')) fileList.push(fullPath);
      continue;
    }
    if (stat.isDirectory()) {
      walkFeatureFiles(fullPath, fileList);
    } else if (entry.endsWith('.feature')) {
      fileList.push(fullPath);
    }
  }
  return fileList;
}

export function getPresentStepLanguages(
  rootDir: string,
  featureFullPath: string
): GherkinScaffoldLanguage[] {
  const present: GherkinScaffoldLanguage[] = [];
  for (const spec of Object.values(GHERKIN_GENERATOR_SPECS)) {
    const stepPath = spec.resolveOutputPath(rootDir, featureFullPath);
    if (fs.existsSync(stepPath) && fs.statSync(stepPath).size > 0) {
      present.push(spec.lang);
    }
  }
  return present.sort(canonicalSort) as GherkinScaffoldLanguage[];
}

export function hasDeterministicStepFile(rootDir: string, featureFullPath: string): boolean {
  return getPresentStepLanguages(rootDir, featureFullPath).length > 0;
}

export function findOrphanFeatureFiles(rootDir: string, expectedRelPaths: Set<string>): string[] {
  const featuresDir = path.join(rootDir, 'tests', 'features');
  const orphans: string[] = [];
  for (const fp of walkFeatureFiles(featuresDir)) {
    const rel = path.relative(rootDir, fp).replace(/\\/g, '/');
    if (!expectedRelPaths.has(rel)) {
      orphans.push(rel);
    }
  }
  return orphans;
}

export interface SyncCheckState {
  outOfSyncFiles: string[];
  missingFiles: string[];
  missingStepFiles: string[];
  stepLanguageMismatches: GherkinStepLanguageMismatch[];
  compilerErrors: string[];
  stepBindingIssues: StepBindingDiagnostic[];
  expectedRelPaths: Set<string>;
  totalFeatures: number;
  featuresOnly: boolean;
}

export function toStepVerifierLanguage(lang: GherkinScaffoldLanguage): StepVerifierLanguage | null {
  const map: Partial<Record<GherkinScaffoldLanguage, StepVerifierLanguage>> = {
    ts: 'typescript',
    py: 'python',
    go: 'go',
    rs: 'rust',
    cs: 'csharp',
  };
  return map[lang] ?? null;
}

export function shouldEnforceStrictStepBindings(
  id: string,
  sourceKind: 'structured-behaviour' | 'domain-lifecycle' | 'fenced',
  relSourcePath?: string
): boolean {
  if (sourceKind === 'structured-behaviour' || sourceKind === 'domain-lifecycle') {
    return true;
  }
  if (relSourcePath && isLegacySddChangeRel(relSourcePath, LEGACY_PDAC_V5_COMPILED_IDS)) {
    return false;
  }
  return !LEGACY_PDAC_V5_COMPILED_IDS.has(id) && !LEGACY_PRE_084_FENCED_STEP_IDS.has(id);
}

export function checkStrictStepBindings(
  rootDir: string,
  targetPath: string,
  id: string,
  sourceKind: 'structured-behaviour' | 'domain-lifecycle' | 'fenced',
  state: SyncCheckState,
  relSourcePath?: string
): void {
  if (!shouldEnforceStrictStepBindings(id, sourceKind, relSourcePath)) return;
  for (const lang of getPresentStepLanguages(rootDir, targetPath)) {
    const verifierLang = toStepVerifierLanguage(lang);
    if (!verifierLang) continue;
    const stepFilePath = GHERKIN_GENERATOR_SPECS[lang].resolveOutputPath(rootDir, targetPath);
    const diags = verifyFeatureStepBindings({
      rootDir,
      featurePath: targetPath,
      stepFilePath,
      language: verifierLang,
    });
    state.stepBindingIssues.push(...diags);
  }
}

export function checkFeatureStepLanguageParity(
  rootDir: string,
  targetPath: string,
  relTarget: string,
  state: SyncCheckState
): void {
  const presentLangs = getPresentStepLanguages(rootDir, targetPath);
  const expectedLangs = resolveFeatureTargetLanguages(rootDir, targetPath);

  if (expectedLangs.length === 0) {
    if (presentLangs.length === 0) {
      state.missingStepFiles.push(relTarget);
    }
    return;
  }

  const missingLangs = expectedLangs.filter((lang) => !presentLangs.includes(lang));
  if (missingLangs.length === 0) return;

  if (presentLangs.length > 0) {
    state.stepLanguageMismatches.push({
      featureFile: relTarget,
      expectedLanguages: expectedLangs,
      foundLanguages: presentLangs,
      missingLanguages: missingLangs,
    });
  } else {
    state.missingStepFiles.push(relTarget);
  }
}

export function verifyExistingFeatureFile(
  rootDir: string,
  targetPath: string,
  expectedContent: string,
  relTarget: string,
  state: SyncCheckState
): void {
  const actualContent = fs.readFileSync(targetPath, 'utf-8');
  if (actualContent.replace(/\r\n/g, '\n') !== expectedContent.replace(/\r\n/g, '\n')) {
    state.outOfSyncFiles.push(relTarget);
  }
  if (!state.featuresOnly) {
    checkFeatureStepLanguageParity(rootDir, targetPath, relTarget, state);
  }
}

export function checkSingleMarkdownFeatureSync(rootDir: string, filePath: string, state: SyncCheckState): void {
  const resolved = resolveFeatureSpecFromFile(rootDir, filePath);
  if (!resolved) return;

  state.totalFeatures++;
  const resolvedRoot = path.resolve(rootDir);
  const rawTarget = resolveFeatureFilePath(rootDir, filePath, resolved.id, resolved.customTarget);
  const targetPath = assertConfinedOutputPath(resolvedRoot, path.resolve(rawTarget));
  const relTarget = path.relative(resolvedRoot, targetPath).replace(/\\/g, '/');
  state.expectedRelPaths.add(relTarget);

  if (!fs.existsSync(targetPath)) {
    state.missingFiles.push(relTarget);
    return;
  }
  verifyExistingFeatureFile(rootDir, targetPath, resolved.content, relTarget, state);
  if (!state.featuresOnly) {
    const relSource = path.relative(rootDir, filePath).replace(/\\/g, '/');
    checkStrictStepBindings(rootDir, targetPath, resolved.id, resolved.sourceKind, state, relSource);
  }
}

export function createSyncCheckState(featuresOnly: boolean): SyncCheckState {
  return {
    outOfSyncFiles: [],
    missingFiles: [],
    missingStepFiles: [],
    stepLanguageMismatches: [],
    compilerErrors: [],
    stepBindingIssues: [],
    expectedRelPaths: new Set<string>(),
    totalFeatures: 0,
    featuresOnly,
  };
}

export function isSyncStateClean(state: SyncCheckState, orphanFeatureFiles: string[]): boolean {
  return (
    state.missingFiles.length === 0 &&
    state.outOfSyncFiles.length === 0 &&
    orphanFeatureFiles.length === 0 &&
    state.missingStepFiles.length === 0 &&
    state.stepLanguageMismatches.length === 0 &&
    state.compilerErrors.length === 0 &&
    state.stepBindingIssues.length === 0
  );
}

export function runSyncCheckForFile(rootDir: string, filePath: string, state: SyncCheckState): void {
  const relSource = path.relative(rootDir, filePath).replace(/\\/g, '/');
  try {
    checkSingleMarkdownFeatureSync(rootDir, filePath, state);
  } catch (err) {
    state.compilerErrors.push(`${relSource}: ${err instanceof Error ? err.message : String(err)}`);
  }
}

export function checkGherkinInSync(
  options: GherkinExtractionOptions = {}
): GherkinSyncCheckResult {
  const rootDir = options.rootDir || process.cwd();
  const state = createSyncCheckState(Boolean(options.featuresOnly));

  for (const filePath of resolveTargetFiles(rootDir, options.targetPath)) {
    runSyncCheckForFile(rootDir, filePath, state);
  }

  const orphanFeatureFiles = options.targetPath ? [] : findOrphanFeatureFiles(rootDir, state.expectedRelPaths);
  return {
    inSync: isSyncStateClean(state, orphanFeatureFiles),
    outOfSyncFiles: state.outOfSyncFiles,
    missingFiles: state.missingFiles,
    orphanFeatureFiles,
    missingStepFiles: state.missingStepFiles,
    stepLanguageMismatches: state.stepLanguageMismatches,
    compilerErrors: state.compilerErrors,
    stepBindingIssues: state.stepBindingIssues,
    totalFeatures: state.totalFeatures,
  };
}

export * from './gherkin-language-resolver.js';
export * from './gherkin-scaffold.js';
export * from './gherkin-auto-scaffold.js';
export * from './gherkin-compiler.js';
export * from './gherkin-step-verifier.js';
export * from './polyglot-registry.js';

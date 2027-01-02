/**
 * AI-SDLC Core Domain Types and Interfaces
 */

// --- Quality Gate Types ---
export type UiModality = 'web' | 'desktop' | 'console' | 'mobile';
export type FunctionVisibility = 'public' | 'non-public';
export type IndirectCoverageScope = 'non-public' | 'all' | 'none';

export interface MutationTestingPolicy {
  min_mutation_score?: number;
  break_on_regression?: boolean;
  report_path?: string;
  incremental?: boolean;
  packages?: string[];
}

export interface QualityPolicy {
  max_cyclomatic: number;
  max_cognitive: number;
  min_maintainability: number;
  max_function_lines: number;
  min_line_coverage: number;
  min_branch_coverage: number;
  min_function_coverage: number;
  enforce_mode: 'STRICT' | 'PERMISSIVE' | string;
  ratchet_mode?: boolean;
  target_directories: string[];
  supported_extensions: string[];
  exclude_patterns: string[];
  test_patterns?: string[];
  require_function_unit_tests?: boolean;
  indirect_coverage_scope?: IndirectCoverageScope;
  require_ui_component_tests?: boolean;
  verify_ui_driver_signatures?: boolean;
  verify_ui_interactive_elements?: boolean;
  ui_component_patterns?: string[];
  ui_test_patterns?: string[];
  mutation_testing?: MutationTestingPolicy;
}

export interface FunctionMetrics {
  functionName: string;
  filePath: string;
  loc: number;
  cyclomatic: number;
  cognitive: number;
  maintainability: number;
  codeSmells: string[];
  line?: number;
  endLine?: number;
  visibility?: FunctionVisibility;
}

export interface LanguageAstReport {
  language: string;
  filePath: string;
  functions: FunctionMetrics[];
  unsafeTypesCount?: number;
  emptyStubsCount?: number;
  rawMetrics?: Record<string, unknown>;
}

export interface AnalysisResult extends FunctionMetrics {
  relPath: string;
  status: 'PASS' | 'FAIL';
  violations: string[];
  toleratedViolations?: string[];
}


export interface QualityBaselineEntry {
  signature: string;
  file: string;
  functionName: string;
  line: number;
  metric: string;
  value?: number;
  threshold?: number;
  message: string;
}

export const MUTATION_ENGINE_IDS = [
  'stryker-js',
  'stryker-net',
  'pitest',
  'mutmut',
  'cargo-mutants',
  'gremlins',
] as const;

export type MutationEngineId = (typeof MUTATION_ENGINE_IDS)[number];

export interface MutationEngineTarget {
  engine: MutationEngineId;
  stackRoot: string;
}

export interface MutationPackageScore {
  score: number;
  totalMutants: number;
}

export type MutationPackageBaseline = MutationPackageScore;

export interface PerEngineMutationBaseline {
  score: number;
  killed: number;
  survived: number;
  timeout: number;
  noCoverage: number;
  totalMutants: number;
  packages?: Record<string, MutationPackageScore>;
  updatedAt: string;
}

export interface MutationBaseline {
  score?: number;
  killed?: number;
  survived?: number;
  timeout?: number;
  noCoverage?: number;
  totalMutants?: number;
  packages?: Record<string, MutationPackageScore>;
  updatedAt?: string;
  engines?: Partial<Record<MutationEngineId, PerEngineMutationBaseline>>;
}

export interface MutationReportSummary extends PerEngineMutationBaseline {
  compileError: number;
  ignored: number;
  packages: Record<string, MutationPackageScore>;
}

export interface MutationDiagnostic {
  code: 'AISDLC007';
  severity: 'error' | 'warning';
  message: string;
  engine?: MutationEngineId;
  packageName?: string;
  currentScore?: number;
  baselineScore?: number;
  minScore?: number;
  delta?: number;
}

export interface MutationGateOptions {
  rootDir?: string;
  policyPath?: string;
  baselinePath?: string;
  reportPath?: string;
  configPath?: string;
  mutate?: string;
  engine?: string;
  incremental?: boolean;
  updateBaseline?: boolean;
  ratchet?: boolean;
  run?: boolean;
}

export interface MutationEngineResult {
  engine: MutationEngineId;
  success: boolean;
  state: 'GATE-PASSED' | 'GATE-BLOCKED';
  score: number;
  killed: number;
  survived: number;
  timeout: number;
  noCoverage: number;
  compileError: number;
  ignored: number;
  totalMutants: number;
  packages: Record<string, MutationPackageScore>;
  baselineScore?: number;
  minMutationScore?: number;
  reportPath: string;
  diagnostics: MutationDiagnostic[];
}

export interface MutationGateResult {
  success: boolean;
  gate: 'AISDLC007';
  state: 'GATE-PASSED' | 'GATE-BLOCKED' | 'SKIPPED';
  engine?: MutationEngineId;
  engines?: MutationEngineResult[];
  score: number;
  killed: number;
  survived: number;
  timeout: number;
  noCoverage: number;
  compileError: number;
  ignored: number;
  totalMutants: number;
  packages: Record<string, MutationPackageScore>;
  baselineScore?: number;
  minMutationScore?: number;
  ratchetActive: boolean;
  baselineUpdated: boolean;
  reportPath: string;
  diagnostics: MutationDiagnostic[];
}

export interface QualityBaseline {
  version: string;
  generatedAt: string;
  totalViolations: number;
  violations: QualityBaselineEntry[];
  mutation?: MutationBaseline;
}

export interface QualityThresholds {
  max_cyclomatic?: number;
  max_cognitive?: number;
  min_maintainability?: number;
  max_function_lines?: number;
  enforce_mode?: 'STRICT' | 'PERMISSIVE' | string;
}

export interface QualityGateOptions {
  rootDir?: string;
  policyPath?: string;
  policy?: QualityPolicy;
  thresholds?: QualityThresholds;
  requireCoverageReport?: boolean;
  requireFunctionUnitTests?: boolean;
  requireUiComponentTests?: boolean;
  verifyUiDriverSignatures?: boolean;
  verifyUiInteractiveElements?: boolean;
  baseline?: boolean | string;
  baselinePath?: string;
  updateBaseline?: boolean;
  ratchet?: boolean;
  files?: string[];
}

export interface UntestedFunctionItem {
  file: string;
  functionName: string;
}

export interface InteractiveUiElementGroup {
  primaryId: string;
  aliases: string[];
}

export interface InteractiveUiElementSummary {
  interactiveCount: number;
  elementIds: string[];
  elementGroups: InteractiveUiElementGroup[];
}

export interface UntestedUiComponentItem {
  file: string;
  componentName: string;
  interactiveElementCount?: number;
  missingInteractiveActions?: boolean;
  untestedElements?: string[];
}

export interface QualityGateResult {
  success: boolean;
  totalFiles: number;
  totalFunctions: number;
  passCount: number;
  failCount: number;
  violationsCount: number;
  results: AnalysisResult[];
  policy: QualityPolicy;
  coverageViolations?: string[];
  untestedFunctions?: UntestedFunctionItem[];
  untestedUiComponents?: UntestedUiComponentItem[];
  reportMarkdown?: string;
  baselineViolationsCount?: number;
  toleratedViolationsCount?: number;
  newViolationsCount?: number;
  baselineUpdated?: boolean;
  violations?: string[];
  targetErrors?: string[];
}

// --- Traceability Types ---
export interface DesignContractDeclaration {
  component?: string;
  interface?: string;
  methods: string[];
}

export interface ContractTraceAudit {
  designId: string;
  component?: string;
  interfaceName?: string;
  method: string;
  implementedInCode: boolean;
  testedInSuite: boolean;
  status: 'COMPLIANT' | 'MISSING_IMPLEMENTATION' | 'MISSING_UNIT_TEST';
}

export interface ArtifactFrontmatter {
  id?: string;
  type?: string;
  title?: string;
  level?: number;
  'bounded-context'?: string;
  'parent-component'?: string;
  'implementation-type'?: 'service' | 'dll' | 'function' | 'composite' | string;
  'satisfies-requirements'?: string[];
  'derives-from'?: string | string[];
  'mitigates-abuse-case'?: string | string[];
  'governs-ropa'?: string | string[];
  'protects-data-assets'?: string | string[];
  'enforced-in-enclave'?: string;
  'cucumber-tags'?: string[];
  contracts?: Array<DesignContractDeclaration | string>;
  [key: string]: unknown;
}

export interface TraceabilityRow {
  id: string;
  title: string;
  type?: string;
  hofId?: string;
  productTraces: string;
  productStatus: 'COMPLIANT' | 'ORPHAN' | 'CONFORME' | 'HUÉRFANO';
  archTraces: string;
  archStatus: 'COMPLIANT' | 'ORPHAN' | 'CONFORME' | 'HUÉRFANO';
  testTraces: string;
  testStatus: 'COMPLIANT' | 'ORPHAN' | 'CONFORME' | 'HUÉRFANO';
  content?: string;
  filePath?: string;
}

export interface TraceabilityOptions {
  rootDir?: string;
  specsDir?: string;
  examplesDir?: string;
  testsDir?: string;
  strictHandoff?: boolean;
  enforceContracts?: boolean;
}

export interface TraceabilityResult {
  success: boolean;
  rows: TraceabilityRow[];
  orphans: TraceabilityRow[];
  orphanCount: number;
  totalRequirements: number;
  contractAudits?: ContractTraceAudit[];
  missingContractsCount?: number;
  reportMarkdown: string;
}

// --- PDaC Handoff & SDD Adapter Types ---
export interface ProductHandoffSubgraph {
  requirements: string[];
  useCases?: string[];
  businessRules?: string[];
  securityRequirements?: string[];
  abuseCases?: string[];
  privacyRequirements?: string[];
  dataAssets?: string[];
  privacyRopa?: string[];
  actors?: string[];
  domainLifecycles?: string[];
  structuredBehaviours?: string[];
  domainTerms?: string[];
  constraints?: string[];
  [key: string]: unknown;
}

export type EscalationTarget = 'ARCHITECTURE' | 'PRODUCT';

export interface HandoffEscalation {
  target: EscalationTarget;
  round: number;
  reportedBy: string;
  reason: string;
  impactedIds?: string[];
  status: 'open' | 'resolved';
  resolvedAt?: string;
}

export interface ProductHandoff {
  id: string; // e.g. HOF-001-TELEMETRY-INGESTION
  type: 'handoff' | 'product-handoff' | string;
  title?: string;
  changeId: string;
  version?: string;
  subgraph: ProductHandoffSubgraph;
  citations?: {
    id?: string;
    targetId?: string;
    expectedDigest?: string;
    anchor?: string;
    comment?: string;
  }[];
  escalations?: HandoffEscalation[];
  createdAt?: string;
  [key: string]: unknown;
}

export type SddFramework = 'openspec' | 'speckit';

export type ChangeProfile = 'patch' | 'minor' | 'major';
export const VALID_CHANGE_PROFILES: readonly ChangeProfile[] = ['patch', 'minor', 'major'] as const;

export interface SddWorkspaceInfo {
  framework: SddFramework;
  changeId: string;
  changeDir: string;
  profile?: ChangeProfile;
  proposalFile?: string;
  specFile?: string;
  designFile?: string;
  tasksFile?: string;
  sidecarFile?: string;
  handoff?: ProductHandoff;
}

export interface SddDepositOptions {
  rootDir?: string;
  changeId: string;
  framework: SddFramework;
  handoff: ProductHandoff;
  destinationDir?: string;
}

export interface SddValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  workspace?: SddWorkspaceInfo;
}

export interface SddIntegrationOptions {
  rootDir?: string;
  changeId: string;
  author?: string;
  date?: string;
  autoArchive?: boolean;
  syncContent?: boolean;
}

export interface SddIntegrateAllOptions {
  rootDir?: string;
  author?: string;
  date?: string;
  autoArchive?: boolean;
  includeCompleted?: boolean;
  syncContent?: boolean;
}

export interface SddIntegrateAllResult {
  success: boolean;
  processedChanges: string[];
  skippedChanges: Array<{ changeId: string; reason: string }>;
  results: SddIntegrationResult[];
  updatedProductArtifacts: string[];
  updatedArchitectureArtifacts: string[];
  createdCanonicalArtifacts: string[];
  syncedDigestsCount: number;
  errors: string[];
}

export interface SddIntegrationResult {
  success: boolean;
  changeId: string;
  completedTasks: string[];
  pendingTasks: string[];
  integratedRequirements: string[];
  updatedProductArtifacts: string[];
  updatedArchitectureArtifacts: string[];
  createdCanonicalArtifacts?: string[];
  syncedContentArtifacts?: string[];
  syncedDigestsCount?: number;
  archived: boolean;
  archivedPath?: string;
  errors: string[];
}

export interface SddChangeScaffoldOptions {
  rootDir?: string;
  name: string;
  changeId?: string;
  id?: string;
  from?: string | string[];
  framework?: SddFramework;
  author?: string;
  profile?: ChangeProfile;
  silent?: boolean;
}

export interface SddChangeScaffoldResult {
  success: boolean;
  changeId: string;
  canonicalId: string;
  profile: ChangeProfile;
  changeDir: string;
  createdFiles: string[];
  productArtifactCreated?: string;
  citedArtifacts: Array<{ id: string; digest: string; title?: string; comment?: string }>;
  similarArtifacts?: Array<{ id: string; title: string; type: string; filePath: string; score: number }>;
  errors: string[];
}

// --- Progressive Friction & Anti-Bypass Types ---
export interface ProgressiveFrictionOptions {
  rootDir?: string;
  changeId?: string;
  changeDir?: string;
  diffFiles?: string[];
  modifiedFiles?: string[];
}

export interface ProgressiveFrictionResult {
  success: boolean;
  profile: ChangeProfile;
  bypassed: boolean;
  violations: string[];
  bypassedRules: string[];
  evaluatedFiles: string[];
  errors: string[];
  reportMarkdown?: string;
}


export interface ChangeDetectionOptions {
  rootDir?: string;
  headRef?: string;
  prTitle?: string;
  prBody?: string;
  changedFiles?: string[];
}

export interface ChangeDetectionResult {
  detected: boolean;
  changeId?: string;
  source?: 'branch' | 'title' | 'body' | 'files' | 'single_active_completed';
  changeDir?: string;
  allTasksCompleted?: boolean;
  completedTasksCount?: number;
  totalTasksCount?: number;
  reasons: string[];
}

export interface SddIntegrationAudit {
  changeId: string;
  status: 'FULLY_INTEGRATED' | 'PARTIALLY_INTEGRATED' | 'UNINTEGRATED';
  completedTasksCount: number;
  totalTasksCount: number;
  integratedRequirements: string[];
  missingRequirements: string[];
  gaps: string[];
}

// --- Tasks Governance Types ---
export type AutonomyMode = 'AUTONOMOUS' | 'HUMAN_REVIEW_PLAN' | 'AMBIGUOUS' | 'HIGH_RISK_MANUAL';

export const VALID_AUTONOMY_MODES: readonly AutonomyMode[] = [
  'AUTONOMOUS',
  'HUMAN_REVIEW_PLAN',
  'AMBIGUOUS',
  'HIGH_RISK_MANUAL'
] as const;

export interface TaskVerification {
  method?: string;
  criteria?: string;
}

export interface TaskItem {
  id: string;
  title?: string;
  complexity?: string;
  riskLevel?: string;
  autonomyMode?: string;
  assignedTo?: string;
  status?: string;
  blockingReason?: string;
  implementsComponents?: string[];
  satisfiesRequirements?: string[];
  implementsContracts?: string[];
  verification: TaskVerification;
}

export interface TaskSummary {
  file: string;
  task: TaskItem;
  hasVerification: boolean;
  validAutonomy: boolean;
  riskAnomaly: boolean;
}

export interface GovernanceOptions {
  rootDir?: string;
  specsDir?: string;
  enforceDesignCoverage?: boolean;
  maxUseCasesPerChange?: number;
}

export interface GovernanceResult {
  success: boolean;
  totalTasks: number;
  verifiedCount: number;
  unverifiedCount: number;
  riskCounts: Record<string, number>;
  modeCounts: Record<string, number>;
  tasks: TaskSummary[];
  violations: string[];
  unassignedDesignScope?: string[];
  reportMarkdown: string;
}

// --- Testing Coverage Types ---
export interface BddVariantCoverage {
  nominal: boolean;
  boundary: boolean;
  invalid: boolean;
  totalScenarios: number;
}

export interface UseCaseFlowAuditItem {
  id: string;
  file: string;
  declaredFlows: string[];
  coveredFlows: string[];
  missingFlows: string[];
  status: 'VERIFICADO_CON_PRUEBA' | 'FALLO_SIN_PRUEBA';
}

export interface RequirementAuditItem {
  id: string;
  title: string;
  file: string;
  isTemplate: boolean;
  method: string;
  testRefs: string;
  existingCount: number;
  bddVariants?: BddVariantCoverage;
  missingVariants?: string[];
  status: 'VERIFICADO_CON_PRUEBA' | 'FALLO_SIN_PRUEBA';
}

export interface TaskAuditItem {
  id: string;
  title: string;
  file: string;
  method: string;
  commandOrCriteria: string;
  status: 'VERIFICADO_CON_PRUEBA' | 'FALLO_SIN_PRUEBA';
}

export interface TestingCoverageOptions {
  rootDir?: string;
  policyPath?: string;
  testPatterns?: string[];
  enforceBddVariants?: boolean;
  enforceUseCaseFlows?: boolean;
  cucumberReportPath?: string;
  enforceCucumberExecution?: boolean;
  enforceBddAttestation?: boolean;
  enforceVerificationEvidence?: boolean;
  verificationEvidencePath?: string;
}

export interface TestingCoverageResult {
  success: boolean;
  totalRequirements: number;
  passedRequirements: number;
  failedRequirements: number;
  totalTasks: number;
  passedTasks: number;
  failedTasks: number;
  requirements: RequirementAuditItem[];
  tasks: TaskAuditItem[];
  useCaseFlows?: UseCaseFlowAuditItem[];
  failedUseCaseFlows?: number;
  cucumberExecution?: {
    evaluatedFeatures: number;
    passedScenarios: number;
    failedScenarios: number;
    passed: boolean;
    attestationValid?: boolean;
    attestationErrors?: string[];
  };
  verificationEvidenceDiagnostics?: Array<{
    code: string;
    severity: string;
    file: string;
    message: string;
    field?: string;
  }>;
  reportMarkdown: string;
}

export type VerificationEvidenceLevel =
  | 'domain'
  | 'component'
  | 'integration'
  | 'end-to-end'
  | 'manual'
  | 'exploratory';

export type VerificationEvidenceOutcome = 'passed' | 'failed' | 'inconclusive';

export interface VerificationEvidenceCitation {
  id: string;
  digest: string;
}

export interface VerificationEvidenceResultEntry {
  'test-id': string;
  level: VerificationEvidenceLevel;
  outcome: VerificationEvidenceOutcome;
  citations: VerificationEvidenceCitation[];
}

export interface VerificationEvidenceDocument {
  format: 'pdac-verification-evidence/v1alpha1';
  provider: string;
  'run-id': string;
  revision: string;
  results: VerificationEvidenceResultEntry[];
}

export interface BuildVerificationEvidenceOptions {
  rootDir?: string;
  provider?: string;
  runId?: string;
  revision?: string;
  results: VerificationEvidenceResultEntry[];
}

export interface AppendVerificationEvidenceOptions {
  rootDir?: string;
  outputPath?: string;
  provider?: string;
  runId?: string;
  results: VerificationEvidenceResultEntry[];
}

// --- Gherkin Extraction Types ---
export interface ExtractedFeature {
  sourceFile: string;
  outputFile: string;
  featureName: string;
  scenarioCount: number;
}

export interface GherkinExtractionOptions {
  rootDir?: string;
  targetPath?: string;
  all?: boolean;
  featuresOnly?: boolean;
}

export interface GherkinExtractionResult {
  success: boolean;
  features: ExtractedFeature[];
  totalScenarios: number;
  compilerErrors?: string[];
}

export type StepVerifierLanguage = 'typescript' | 'python' | 'go' | 'rust' | 'csharp';
export type StepBindingDefectKind = 'undefined' | 'ambiguous' | 'pending' | 'unsafe-regex';

export interface StepBindingDiagnostic {
  code: 'AISDLC005';
  severity: 'error';
  file: string;
  step: string;
  language: StepVerifierLanguage;
  classification: StepBindingDefectKind;
  message: string;
}

export interface GherkinStepLanguageMismatch {
  featureFile: string;
  expectedLanguages: GherkinScaffoldLanguage[];
  foundLanguages: GherkinScaffoldLanguage[];
  missingLanguages: GherkinScaffoldLanguage[];
}

export interface GherkinSyncCheckResult {
  inSync: boolean;
  outOfSyncFiles: string[];
  missingFiles: string[];
  orphanFeatureFiles?: string[];
  missingStepFiles?: string[];
  stepLanguageMismatches?: GherkinStepLanguageMismatch[];
  compilerErrors?: string[];
  stepBindingIssues?: StepBindingDiagnostic[];
  totalFeatures: number;
}

export type GherkinScaffoldLanguage = 'ts' | 'py' | 'go' | 'rs' | 'cs' | 'java' | 'kt' | 'c' | 'cpp';

export interface GherkinGeneratorSpec {
  lang: GherkinScaffoldLanguage;
  generatorBin: string;
  versionArgs: string[];
  scaffoldArgs: (featurePath: string) => string[];
  installCommand: string;
  installCmd: string;
  installArgs: string[];
  license: string;
  emitsSourceStdout?: boolean;
  resolveOutputPath: (rootDir: string, featurePath: string) => string;
}

export interface GherkinScaffoldExecResult {
  status: number | null;
  stdout: string;
  stderr: string;
  error?: Error;
}

export type GherkinScaffoldExecFn = (
  cmd: string,
  args: string[]
) => GherkinScaffoldExecResult;

export interface GherkinScaffoldOptions {
  rootDir?: string;
  featurePath: string;
  lang: string | string[];
  outputPath?: string;
  installMissing?: boolean;
  allowFallback?: boolean;
  execFn?: GherkinScaffoldExecFn;
}

export type GherkinScaffoldStatus =
  | 'GENERATED_NATIVE'
  | 'GENERATOR_MISSING'
  | 'GENERATED_FALLBACK'
  | 'ERROR';

export interface GherkinScaffoldResult {
  success: boolean;
  status: GherkinScaffoldStatus;
  errorCode?: 'ERR_FEATURE_NOT_FOUND' | 'ERR_UNSUPPORTED_LANGUAGE' | 'ERR_INSTALL_FAILED';
  lang: string;
  langs?: GherkinScaffoldLanguage[];
  featureFile: string;
  outputFile?: string;
  outputFiles?: string[];
  generatorBin?: string;
  nativeCommand?: string;
  installCommand?: string;
  license?: string;
  fallbackReason?: string;
  content?: string;
  scenariosCount: number;
  stepsCount: number;
  results?: GherkinScaffoldResult[];
}


// --- License Compliance Types ---
export type VexAnalysisState = 'not_affected' | 'affected' | 'fixed' | 'in_triage';

export type VexAnalysisJustification =
  | 'code_not_present'
  | 'code_not_reachable'
  | 'requires_configuration'
  | 'requires_dependency'
  | 'requires_environment'
  | 'protected_by_compiler'
  | 'protected_at_runtime'
  | 'protected_at_perimeter'
  | 'protected_by_mitigating_control';

export interface VexStatement {
  id: string; // e.g., CVE-2023-45857
  package?: string;
  state: VexAnalysisState;
  justification?: VexAnalysisJustification;
  detail?: string;
  response?: Array<'can_not_fix' | 'will_not_fix' | 'update' | 'rollback' | 'workaround_available'>;
}

export interface CycloneDxVulnerability {
  id: string;
  source?: { name?: string; url?: string };
  ratings?: Array<{ score?: number; severity?: string; method?: string; vector?: string }>;
  analysis?: {
    state: VexAnalysisState;
    justification?: VexAnalysisJustification;
    detail?: string;
    response?: string[];
  };
  affects?: Array<{ ref: string }>;
}

export interface LicensePolicy {
  version: string;
  permitted: string[];
  restricted: string[];
  blocked: string[];
  exception_packages?: Record<string, string>;
  vex_statements?: VexStatement[];
}

export interface LicenseViolation {
  packageName: string;
  version?: string;
  license: string;
  reason: string;
  category: 'BLOCKED' | 'RESTRICTED' | 'UNRECOGNIZED';
}

export type ScaTool = 'native' | 'license-checker' | 'trivy' | 'syft';

export type UnresolvedLicenseReason =
  | 'cli_not_installed'
  | 'cli_timeout'
  | 'cache_missing'
  | 'invalid_output'
  | 'output_too_large'
  | 'cli_failed'
  | 'blocked_by_repo_config'
  | 'path_rejected'
  | 'budget_exceeded';

export type LicenseProvenance = 'local-metadata' | 'cli' | 'sbom-declared';

export interface ScannedDependency {
  name: string;
  version: string;
  spdxLicense: string;
  purl?: string;
  path?: string;
  licenseFile?: string;
  repository?: string;
  author?: string;
  isDirect?: boolean;
  unresolvedReason?: UnresolvedLicenseReason;
  provenance?: LicenseProvenance;
}

export interface CycloneDxLicense {
  license: {
    id?: string;
    name?: string;
  };
}

export interface CycloneDxComponent {
  type: 'library' | 'application' | 'framework';
  name: string;
  version: string;
  purl?: string;
  author?: string;
  licenses?: CycloneDxLicense[];
}

export interface CycloneDxBom {
  bomFormat: 'CycloneDX';
  specVersion: '1.5';
  version: number;
  serialNumber: string;
  metadata: {
    timestamp: string;
    tools: Array<{ vendor: string; name: string; version: string }>;
    component: {
      type: string;
      name: string;
      version: string;
    };
  };
  components: CycloneDxComponent[];
  vulnerabilities?: CycloneDxVulnerability[];
}

export interface ScaVulnerability {
  id: string;
  packageName: string;
  installedVersion: string;
  fixedVersion?: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'UNKNOWN';
  ecosystem?: string;
  purl?: string;
  cvssV3Score?: number;
  cvssV3Vector?: string;
  title?: string;
  description?: string;
  primaryUrl?: string;
}

export interface VulnerabilityThresholds {
  failOnSeverity?: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  maxCvssScore?: number;
}

export interface LicenseVerificationOptions {
  rootDir?: string;
  policyPath?: string;
  manifestPath?: string;
  dynamic?: boolean;
  tool?: ScaTool;
  depth?: 'direct' | 'transitive';
  generateSbom?: boolean;
  sbomPath?: string;
  sbomInputPath?: string;
  generateNotices?: boolean;
  noticesPath?: string;
  productionOnly?: boolean;
  scanVulnerabilities?: boolean;
  vulnerabilityThresholds?: VulnerabilityThresholds;
  nonInteractive?: boolean;
  noInstallPrompt?: boolean;
  ci?: boolean;
  isTTY?: boolean;
  failOnMissingTool?: boolean;
  confirmInstall?: (spec: import('../verifiers/tool-installer.js').ToolInstallSpec) => Promise<boolean> | boolean;
}

export interface LicenseVerificationResult {
  success: boolean;
  passed?: boolean;
  totalEvaluated: number;
  permittedCount: number;
  violations: LicenseViolation[];
  reportMarkdown: string;
  sbomPath?: string;
  noticesPath?: string;
  scannedDependencies?: ScannedDependency[];
  vulnerabilities?: ScaVulnerability[];
  vulnerabilitiesSkipped?: boolean;
  vulnerabilitiesSkipReason?: string;
  warnings?: string[];
}

// --- PDaC Graph & Cryptographic Drift Types ---
export interface PdacNode {
  id: string;
  type: string;
  filePath: string;
  title?: string;
  digest: string;
  rawDigest?: string;
  rawContent: string;
  citations: {
    targetId: string;
    expectedDigest?: string;
    anchor?: string;
  }[];
}

export interface PdacDrift {
  sourceId: string;
  targetId: string;
  sourceFile: string;
  expectedDigest: string;
  actualDigest: string;
}

export interface PdacGraphOptions {
  rootDir?: string;
}

export interface PdacInvalidAnchor {
  sourceFile: string;
  targetId: string;
  anchor: string;
  reason: string;
}

export interface PdacUnresolvedCitation {
  sourceFile: string;
  targetId: string;
}

export interface PdacGraphResult {
  success: boolean;
  totalNodes: number;
  totalEdges: number;
  drifts: PdacDrift[];
  unresolvedCount?: number;
  unresolvedCitations?: PdacUnresolvedCitation[];
  invalidAnchors?: PdacInvalidAnchor[];
  reportMarkdown: string;
}

export interface PdacSyncOptions {
  rootDir?: string;
  targetPath?: string;
}

export interface PdacSyncDetail {
  sourceFile: string;
  targetId: string;
  previousDigest: string;
  newDigest: string;
}

export interface PdacSyncResult {
  success: boolean;
  syncedCount: number;
  updatedFiles: string[];
  details: PdacSyncDetail[];
}

export interface PreflightGateSummary {
  name: string;
  status: 'PASSED' | 'FAILED' | 'FIXED' | 'WARNING';
  message: string;
  remediation?: string;
}

export interface PreflightCheckOptions {
  root?: string;
  fix?: boolean;
  silent?: boolean;
}

export interface PreflightCheckResult {
  success: boolean;
  autoFixExecuted: boolean;
  gherkinSynced: number;
  digestsSynced: number;
  gates: PreflightGateSummary[];
}

// --- Quality Report Types ---
export type CoverageFormat =
  | 'istanbul'
  | 'lcov'
  | 'cobertura'
  | 'jacoco'
  | 'go-coverprofile'
  | 'llvm-cov';

export interface CodeCoverageSummary {
  linesPct: number;
  branchesPct: number;
  functionsPct: number;
  statementsPct?: number;
  source: string;
  format?: CoverageFormat;
}

export interface QualityReportOptions {
  rootDir?: string;
  policyPath?: string;
  thresholds?: QualityThresholds;
}

export interface QualityReportResult {
  markdown: string;
  totalFiles: number;
  totalFunctions: number;
  avgMaintainability: number;
  avgCyclomatic: number;
  verdict: 'PASS' | 'FAIL';
  coverage?: CodeCoverageSummary | null;
}

// --- Git Workflow Types ---
export interface BranchValidationSuccess {
  valid: true;
  tier: 1 | 2 | 3 | 4;
  tierName: string;
  parentRequirement: string;
  targetMerge: string;
  id?: string;
  parentId?: string;
  taskId?: string;
}

export interface BranchValidationError {
  valid: false;
  tier: 0;
  tierName: 'Inválido';
  error: string;
}

export type BranchClassificationResult = BranchValidationSuccess | BranchValidationError;

export interface BranchHierarchyPlan {
  version: string;
  feature: string;
  tasks: string[];
  planText: string;
}

// --- Artifact Schema Validation Types ---
export interface ArtifactSchemaOptions {
  rootDir?: string;
  targetPath?: string;
  schemaDir?: string;
}

export interface ArtifactSchemaViolation {
  filePath: string;
  id?: string;
  type?: string;
  schemaId?: string;
  property?: string;
  message: string;
}

export interface ArtifactValidationResult {
  valid: boolean;
  filePath: string;
  id?: string;
  type?: string;
  schemaId?: string;
  errors: string[];
}

export interface ArtifactSchemaResult {
  success: boolean;
  totalEvaluated: number;
  validCount: number;
  invalidCount: number;
  violations: ArtifactSchemaViolation[];
  results: ArtifactValidationResult[];
}

// --- Git Task Checkout Types ---
export interface ActiveTaskMatch {
  taskId: string;
  taskTitle: string;
  changeId: string;
  changeDir: string;
  version: string;
}

export interface GitCheckoutTaskOptions {
  rootDir?: string;
  parallel?: boolean;
  streamlined?: boolean;
}

export interface TaskKpiSummary {
  taskId: string;
  commits: number;
  fixCommits: number;
  linesAdded: number;
  linesDeleted: number;
  codeChurnPercent: number;
  totalTokens: number;
  activeTimeSeconds: number;
  reworkTokens: number;
  reworkTokensPercent: number;
  reworkTimeSeconds: number;
  reworkTimePercent: number;
  isFirstTimeRight: boolean;
}

export interface GitCheckoutTaskResult {
  success: boolean;
  taskId: string;
  changeId?: string;
  releaseBranch?: string;
  featureBranch?: string;
  taskBranch?: string;
  createdBranches: string[];
  switchedBranch?: string;
  error?: string;
  availableTasks?: Array<{ id: string; title: string; changeId: string }>;
}

// --- Duplicate Requirements Verifier Types ---
export type DuplicateSeverity = 'ERROR' | 'WARNING';

export type DuplicateIssueType =
  | 'ID_COLLISION'
  | 'EXACT_CONTENT'
  | 'TITLE_SIMILARITY'
  | 'SEMANTIC_DUPLICATE'
  | 'SEMANTIC_OVERLAP'
  | 'BDD_TAG_COLLISION'
  | 'SHARED_BUSINESS_RULE';

export interface DuplicateIssue {
  type: DuplicateIssueType;
  severity: DuplicateSeverity;
  id: string;
  file: string;
  conflictingId?: string;
  conflictingFile?: string;
  message: string;
  similarityScore?: number;
}

export interface DuplicateVerifierOptions {
  rootDir?: string;
  specsDir?: string;
  examplesDir?: string;
  titleSimilarityThreshold?: number; // default: 0.85
  semanticErrorThreshold?: number; // default: 0.82
  semanticWarningThreshold?: number; // default: 0.65
  allowWarnings?: boolean;
}

export interface SemanticSearchMatch {
  id: string;
  title: string;
  type: string;
  category?: string;
  status?: string;
  filePath: string;
  score: number;
  titleScore: number;
  normativeScore: number;
  gherkinScore: number;
  matchedTerms: string[];
  summary: string;
  derivesFrom: string[];
}

export interface SemanticSearchOptions {
  rootDir?: string;
  limit?: number;
  minScore?: number;
  types?: string[];
}

export interface SemanticSearchResult {
  query: string;
  totalIndexed: number;
  matches: SemanticSearchMatch[];
}

export interface DuplicateVerifierResult {
  success: boolean;
  totalRequirements: number;
  errorCount: number;
  warningCount: number;
  issues: DuplicateIssue[];
  reportMarkdown?: string;
}

// --- Secret Scanning & Gitleaks Types ---
export type SecretFindingType =
  | 'PRIVATE_KEY'
  | 'AWS_CREDENTIAL'
  | 'GITHUB_TOKEN'
  | 'SLACK_TOKEN'
  | 'GOOGLE_API_KEY'
  | 'OPENAI_API_KEY'
  | 'STRIPE_API_KEY'
  | 'JWT_TOKEN'
  | 'GENERIC_HIGH_ENTROPY_SECRET'
  | 'GITLEAKS_FINDING';

export interface SecretViolation {
  filePath: string;
  relPath: string;
  lineNumber: number;
  type: SecretFindingType;
  maskedMatch: string;
  ruleId: string;
  entropy?: number;
  message: string;
}

export interface SecretVerifierOptions {
  rootDir?: string;
  diff?: boolean;
  baseBranch?: string;
  entropyThreshold?: number; // default: 4.3
  gitleaks?: boolean;
  excludePatterns?: string[];
  ignoreSecrets?: string[];
}

export interface SecuritySuppression {
  kind: 'sast' | 'secret';
  ruleId?: string;
  reason?: string;
  expires?: string;
  approvedBy?: string;
  status: 'active' | 'expired' | 'invalid';
  filePath: string;
  lineNumber: number;
  rawComment: string;
  invalidReason?: string;
}

export interface SecretVerifierResult {
  success: boolean;
  totalFilesScanned: number;
  findingsCount: number;
  findings: SecretViolation[];
  scannedWithGitleaks: boolean;
  suppressions?: SecuritySuppression[];
  reportMarkdown?: string;
}

// --- SAST (Static Application Security Testing) Types ---
export type SastSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export type SastFindingType =
  | 'SQL_INJECTION'
  | 'COMMAND_INJECTION'
  | 'SSRF'
  | 'PATH_TRAVERSAL'
  | 'UNSAFE_EVAL'
  | 'PROMPT_INJECTION_RISK'
  | 'SEMGREP_FINDING';

export interface SastViolation {
  filePath: string;
  relPath: string;
  lineNumber: number;
  ruleId: string;
  type: SastFindingType;
  severity: SastSeverity;
  snippet: string;
  message: string;
}

export interface SastVerifierOptions {
  rootDir?: string;
  semgrep?: boolean;
  targetDirectories?: string[];
  minSeverity?: SastSeverity;
  sarifPaths?: string[];
  orchestrate?: boolean;
  nonInteractive?: boolean;
  noInstallPrompt?: boolean;
  ci?: boolean;
  isTTY?: boolean;
  failOnMissingTool?: boolean;
  confirmInstall?: (spec: import('../verifiers/tool-installer.js').ToolInstallSpec) => Promise<boolean> | boolean;
}

export interface SastVerifierResult {
  success: boolean;
  totalFilesScanned: number;
  violationsCount: number;
  violations: SastViolation[];
  suppressions?: SecuritySuppression[];
  reportMarkdown?: string;
  warnings?: string[];
  executedTools?: string[];
}

export interface PromptInjectionFinding {
  ruleId: string;
  severity: SastSeverity;
  pattern: string;
  snippet: string;
  lineNumber?: number;
  message: string;
}

// --- Interactive Web Dashboard & Cytoscape Graph Types ---
export type GraphNodeLayer = 'product' | 'requirement' | 'architecture' | 'test';
export type GraphNodeStatus = 'COMPLIANT' | 'ORPHAN' | 'DRIFT' | 'REVIEW' | 'CONFORME' | 'HUÉRFANO';
export type GraphNodeType =
  | 'architecture-introduction'
  | 'journey'
  | 'actor'
  | 'threat-actor'
  | 'use-case'
  | 'business-rule'
  | 'abuse-case'
  | 'hazard'
  | 'data-asset'
  | 'privacy-ropa'
  | 'requirement'
  | 'security-requirement'
  | 'safety-requirement'
  | 'privacy-requirement'
  | 'component'
  | 'adr'
  | 'security-enclave'
  | 'bdd-feature'
  | 'code-test'
  | string;

export interface CytoscapeNodeData {
  id: string;
  label: string;
  title: string;
  type: GraphNodeType;
  layer: GraphNodeLayer;
  status: GraphNodeStatus;
  filePath?: string;
  content?: string;
  digest?: string;
  details?: Record<string, unknown>;
  upstream?: string[];
  downstream?: string[];
}

export interface CytoscapeEdgeData {
  id: string;
  source: string;
  target: string;
  label?: string;
  relation: string;
  status?: GraphNodeStatus;
}

export interface CytoscapeElement {
  group: 'nodes' | 'edges';
  data: CytoscapeNodeData | CytoscapeEdgeData;
  classes?: string;
}

export interface DashboardHistoricalKpi {
  id: string;
  label: string;
  timestamp: string;
  kloc: number;
  commits: number;
  bugs: number;
  defectDensity: number;
  reworkPercent: number;
  costUsd: number;
}

export interface DashboardOptions {
  rootDir?: string;
  outputPath?: string;
  title?: string;
  includeHistoricalKpis?: boolean;
}

export interface DashboardResult {
  outputPath: string;
  totalNodes: number;
  totalEdges: number;
  conformingCount: number;
  issueCount: number;
  nodesByLayer: Record<GraphNodeLayer, number>;
  metrics: {
    totalFiles: number;
    totalFunctions: number;
    avgMaintainability: number;
    avgCyclomatic: number;
    qualityVerdict: 'PASS' | 'FAIL';
    autonomyDistribution: Record<string, number>;
    traceabilityRatio: number;
    bddCoverageRatio: number;
    userManualCoverageRatio?: number;
    productionManualCoverageRatio?: number;
    manualsCount?: number;
  };
  html: string;
}

// --- Operational Manuals (MAN-USER & MAN-PROD) Verification Types ---
export interface ManualDocumentItem {
  id: string;
  type: 'user-manual' | 'production-manual';
  title: string;
  status: string;
  version: string;
  appliesToVersion: string;
  filePath: string;
  targetAudience: string[];
  allowedRoles: string[];
  journeysCovered: string[];
  useCasesCovered: string[];
  componentsCovered: string[];
  enclavesInvolved: string[];
  body: string;
}

export interface ManualsCoverageSummary {
  totalJourneys: number;
  coveredJourneys: number;
  uncoveredJourneys: string[];
  totalUseCases: number;
  coveredUseCases: number;
  uncoveredUseCases: string[];
  userCoveragePct: number;
  totalComponents: number;
  coveredComponents: number;
  uncoveredComponents: string[];
  totalEnclaves: number;
  coveredEnclaves: number;
  uncoveredEnclaves: string[];
  productionCoveragePct: number;
}

export interface ManualsVerificationOptions {
  rootDir?: string;
  branch?: string;
  profile?: ChangeProfile;
  strict?: boolean;
}

export interface ManualsVerificationResult {
  success: boolean;
  status: 'PASSED' | 'WARNING' | 'FAILED';
  enforcementMode: 'ADVISORY' | 'STRICT_RELEASE';
  branch: string;
  profile: ChangeProfile;
  userManuals: ManualDocumentItem[];
  productionManuals: ManualDocumentItem[];
  coverage: ManualsCoverageSummary;
  warnings: string[];
  violations: string[];
}

// --- Privacy-by-Design as Code (PDaC) & Data Protection Types ---
export type PrivacyFindingType =
  | 'PII_IN_LOGS'
  | 'PII_IN_LLM_PROMPT'
  | 'HARDCODED_PII_IN_CODE'
  | 'MISSING_RETENTION_POLICY'
  | 'UNREGISTERED_ROPA'
  | 'MISSING_PRIVACY_CONTROL'
  | 'UNAPPROVED_SUBPROCESSOR'
  | 'DPIA_APPROVAL_REQUIRED';

export interface PrivacyClassificationRule {
  action: 'ALLOW' | 'STRICT_GOVERNANCE' | 'DPIA_APPROVAL_REQUIRED' | 'DENY';
  description?: string;
  exception_requires?: string;
  require_ropa_entry?: boolean;
  require_dpia_artifact?: boolean;
  encryption_at_rest: boolean;
  encryption_in_transit: boolean;
  require_field_level_encryption?: boolean;
  allow_in_logs: boolean;
  log_masking_strategy?: string;
  allow_in_ai_prompts: boolean;
  max_retention_days?: number;
  require_right_to_erasure?: boolean;
}

export interface PrivacyPolicy {
  version: string;
  project: string;
  regulatory_frameworks: string[];
  default_action: string;
  classifications: Record<string, PrivacyClassificationRule>;
  cross_border_transfers?: {
    allowed_regions?: string[];
    require_scc_for_third_countries?: boolean;
    approved_subprocessors?: string[];
  };
  agent_guardrails: {
    forbid_real_pii_in_tests: boolean;
    forbid_pii_in_console_or_logger: boolean;
    require_dto_projection_for_pii: boolean;
    on_special_category_detected?: {
      action: string;
      notification_tag: string;
      message: string;
    };
  };
  ci_gates: {
    fail_on_unregistered_pii: boolean;
    fail_on_pii_in_logs: boolean;
    fail_on_missing_retention_policy: boolean;
    fail_on_unapproved_subprocessor?: boolean;
    generate_ropa_inventory: boolean;
    output_ropa_file: string;
    output_privacy_report: string;
  };
}

export interface DataAssetField {
  name: string;
  sensitivity?: string;
  maskingStrategy?: string;
}

export interface DataAssetSummary {
  id: string;
  title: string;
  classification: string;
  piiCategories: string[];
  dataSubjects: string[];
  retentionPeriod: string;
  erasureMethod: string;
  filePath: string;
  fields?: DataAssetField[];
}

export interface PrivacyRopaSummary {
  id: string;
  title: string;
  lawfulBasis: string;
  processingPurpose: string;
  useCases: string[];
  dataAssets: string[];
  dataSubjects: string[];
  retentionTtl: string;
  crossBorderTransfer: boolean;
  subprocessors: string[];
  dpiaRequired: boolean;
  dpiaReference?: string | null;
  mitigatedBy: string[];
  filePath: string;
}

export interface PrivacyViolation {
  ruleId: string;
  type: PrivacyFindingType;
  severity: SastSeverity;
  filePath: string;
  relPath: string;
  lineNumber?: number;
  snippet?: string;
  message: string;
}

export interface PrivacyVerifierOptions {
  rootDir?: string;
  policyPath?: string;
  targetDirectories?: string[];
  generateRopa?: boolean;
  ropaOutputPath?: string;
  reportOutputPath?: string;
}

export interface PrivacyVerifierResult {
  success: boolean;
  totalFilesScanned: number;
  dataAssetsCount: number;
  ropaRecordsCount: number;
  privacyRequirementsCount: number;
  violationsCount: number;
  dpiaRequiredCount: number;
  dataAssets: DataAssetSummary[];
  ropaRecords: PrivacyRopaSummary[];
  violations: PrivacyViolation[];
  ropaMarkdown: string;
  reportMarkdown: string;
  ropaOutputPath?: string;
  reportOutputPath?: string;
}

// --- OASIS SARIF 2.1.0 Types ---
export type SarifLevel = "error" | "warning" | "note" | "none";

export interface SarifMultiformatMessageString {
  text: string;
  markdown?: string;
}

export interface SarifRuleConfiguration {
  level?: SarifLevel;
}

export interface SarifReportingDescriptor {
  id: string;
  name?: string;
  shortDescription?: { text: string };
  fullDescription?: { text: string };
  defaultConfiguration?: SarifRuleConfiguration;
  helpUri?: string;
  help?: SarifMultiformatMessageString;
  properties?: {
    tags?: string[];
    cwe?: string[];
    owasp?: string[];
    precision?: string;
    securitySeverity?: string;
    [key: string]: unknown;
  };
}

export interface SarifArtifactLocation {
  uri: string;
  uriBaseId?: string;
}

export interface SarifRegion {
  startLine: number;
  startColumn?: number;
  endLine?: number;
  endColumn?: number;
}

export interface SarifPhysicalLocation {
  artifactLocation: SarifArtifactLocation;
  region?: SarifRegion;
}

export interface SarifLocation {
  physicalLocation: SarifPhysicalLocation;
}

export interface SarifUriBaseId {
  uri?: string;
  uriBaseId?: string;
}

export interface SarifResult {
  ruleId?: string;
  level?: SarifLevel;
  message?: { text?: string };
  locations?: SarifLocation[];
  ruleIndex?: number;
  properties?: Record<string, unknown>;
}

export interface SarifToolDriver {
  name: string;
  version?: string;
  informationUri?: string;
  rules?: SarifReportingDescriptor[];
}

export interface SarifRun {
  tool: {
    driver: SarifToolDriver;
  };
  originalUriBaseIds?: Record<string, SarifUriBaseId>;
  results: SarifResult[];
}

export interface SarifDocument {
  $schema: string;
  version: "2.1.0";
  runs: SarifRun[];
}

export interface GenerateSarifOptions {
  sastResult?: SastVerifierResult;
  secretsResult?: SecretVerifierResult;
  toolName?: string;
  toolVersion?: string;
  informationUri?: string;
}


export interface BddStepExecution {
  keyword: string;
  text: string;
  status: 'passed' | 'failed' | 'undefined' | 'skipped';
  durationMs: number;
  errorMessage?: string;
}

export interface BddScenarioExecution {
  name: string;
  tags: string[];
  status: 'passed' | 'failed' | 'undefined';
  steps: BddStepExecution[];
}

export interface BddAttestationRecord {
  featureUri: string;
  featureSha256: string;
  commitSha: string | null;
  reportDigestSha256: string;
  signatureSha256: string;
  attestedAt: string;
}

export interface BddAttestationVerificationResult {
  valid: boolean;
  hasAttestation: boolean;
  errors: string[];
  verifiedFeatures: number;
}

export interface BddFeatureExecutionReport {
  uri: string;
  featureName: string;
  tags: string[];
  scenarios: BddScenarioExecution[];
  passed: boolean;
  featureSha256?: string;
  commitSha?: string | null;
}

// --- Element Inspector Types ---
export interface InspectRelation {
  id: string;
  type: string;
  direction: 'upstream' | 'downstream' | 'bidirectional';
  relation: string;
  title?: string;
  filePath?: string;
}

export interface InspectSemanticMatch {
  id: string;
  type: string;
  layer: string;
  title: string;
  filePath?: string;
  score: number;
  matchedSymbols?: string[];
  matchedTokens?: string[];
  summary?: string;
}

export interface InspectResult {
  found: boolean;
  query: string;
  id?: string;
  title?: string;
  type?: string;
  layer?: string;
  filePath?: string;
  status?: string;
  summary: string;
  upstream: InspectRelation[];
  downstream: InspectRelation[];
  relatedItems: InspectRelation[];
  semanticMatches?: InspectSemanticMatch[];
  metrics?: Record<string, unknown>;
  contentPreview?: string;
}

export interface InspectOptions {
  rootDir?: string;
}

// --- Architecture Verification & Gate 15 Types (CHG-098) ---
export type ArchitectureVerificationKind =
  | 'fitness-function'
  | 'contract-test'
  | 'e2e'
  | 'bdd'
  | 'infra-test'
  | 'performance'
  | 'non-executable';

export interface ArchitectureVerificationEntry {
  id: string;
  kind: ArchitectureVerificationKind;
  rule: string;
  'verified-by-tests'?: string[];
  rationale?: string;
}

export interface ComponentArchitectureBoundaries {
  'source-paths': string[];
  'allowed-dependencies'?: string[];
  'forbidden-dependencies'?: string[];
}

export type ArchitectureViolationCode =
  | 'INVALID_FRONTMATTER'
  | 'INVALID_VERIFICATION_CONTRACT'
  | 'MISSING_NON_EXECUTABLE_RATIONALE'
  | 'UNSAFE_PATH_REFERENCE'
  | 'MISSING_TEST_LINKAGE'
  | 'MISSING_VERIFICATION_EVIDENCE'
  | 'UNSAFE_BOUNDARY_GLOB'
  | 'ZERO_MATCH_SOURCE_PATHS'
  | 'CODE_GRAPH_INDEX_TRUNCATED'
  | 'FORBIDDEN_DEPENDENCY_IMPORT'
  | 'DISALLOWED_DEPENDENCY_IMPORT';

export interface ArchitectureVerificationViolation {
  code: ArchitectureViolationCode;
  artifactId: string;
  artifactType: string;
  file: string;
  ruleKind: 'frontmatter' | 'verification' | 'architecture-boundaries';
  checkId?: string;
  jsonPointer?: string;
  sourceFile?: string;
  targetImport?: string;
  message: string;
}

export interface ArchitectureArtifactAuditItem {
  id: string;
  type: string;
  file: string;
  executableChecks: number;
  verifiedExecutableChecks: number;
  nonExecutableChecks: number;
  boundaryRulesChecked: number;
  matchedSourceFiles: number;
  status: 'COMPLIANT' | 'FAILED';
  violations: ArchitectureVerificationViolation[];
}

export interface ArchitectureVerificationOptions {
  rootDir?: string;
  featureTagMap?: ReadonlyMap<string, readonly string[]>;
  customTestPatterns?: readonly string[];
  enforceEvidence?: boolean;
  evidenceRelPath?: string;
}

export interface ArchitectureVerificationResult {
  success: boolean;
  evaluatedArtifacts: number;
  compliantArtifacts: number;
  failedArtifacts: number;
  artifacts: ArchitectureArtifactAuditItem[];
  violations: ArchitectureVerificationViolation[];
}

export type TestQualityLanguage = 'typescript' | 'javascript' | 'python' | 'go' | 'rust' | 'csharp' | 'java';

export type TestQualityViolationCode =
  | 'TAUTOLOGICAL_ASSERTION'
  | 'ASSERTIONLESS_TEST'
  | 'SWALLOWED_EXCEPTION'
  | 'TRIVIAL_EMPTY_TEST'
  | 'NO_SUT_COUPLING_TEST'
  | 'FILE_SIZE_LIMIT_EXCEEDED'
  | 'UNSAFE_TEST_PATH';

export interface TestQualityViolation {
  code: TestQualityViolationCode;
  file: string;
  line: number;
  testName: string;
  language: TestQualityLanguage;
  message: string;
}

export interface TestQualityVerificationOptions {
  rootDir: string;
}

export interface TestQualityVerificationResult {
  success: boolean;
  filesScanned: number;
  testsAnalyzed: number;
  violationsCount: number;
  violations: TestQualityViolation[];
}

export * from './regulatory-compliance.js';
export * from './doctor.js';
export * from './migrate.js';


/**
 * CLI Handler: aisdlc verify
 */

import pc from 'picocolors';
import * as fs from 'node:fs';
import * as path from 'path';
import * as readline from 'node:readline/promises';
import {
  writeReportFileIfChanged,
  checkGherkinInSync,
  confineWorkspacePath,
  detectMutationEngineTargets,
  parseQualityPolicy,
  resolveMutationEngineReportPath,
  verifyArchitectureCoverage,
  verifyTestQuality,
  verifyArtifactDuplicates,
  verifyArtifactsSchemas,
  verifyLicenses,
  verifyLicensesAsync,
  verifyMutationGate,
  verifyPdacGraph,
  verifyPrivacy,
  verifyProgressiveFriction,
  verifyQualityGate,
  verifySast,
  verifySastAsync,
  SarifIngestionError,
  verifySecrets,
  verifySkillExecutionEvidence,
  verifySkillsIntegrity,
  verifyTasksGovernance,
  verifyTestingCoverage,
  verifyTraceability,
  generateSuppressionsAuditReport,
  generateSecuritySarifReport,
  runPolyglotLinters,
  serializeSarifDocument,
  writeSecuritySarifReport,
  type ArchitectureVerificationResult,
  type TestQualityVerificationResult,
  type MutationEngineId,
  type MutationGateResult,
  type PolyglotLinterResult,
  type SecuritySuppression,
  type SastSeverity,
  type ToolInstallSpec,
} from '@aisdlc/core';

export function createTtyConfirmInstall() {
  return async (spec: ToolInstallSpec): Promise<boolean> => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    try {
      const answer = await rl.question(
        `Tool "${spec.tool}" is not installed. Run "${spec.displayCommand}"? [y/N] `
      );
      return /^y(es)?$/i.test(answer.trim());
    } finally {
      rl.close();
    }
  };
}

export function parseOptionalFiniteNumber(
  value: number | string | undefined,
  optionName: string
): number | undefined {
  if (value === undefined || (typeof value === 'string' && value.trim() === '')) {
    return undefined;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new Error(`Invalid numeric value for ${optionName}: ${String(value)}`);
  }
  return parsed;
}

export interface VerifyBaseOptions {
  root?: string;
  silent?: boolean;
  json?: boolean;
  format?: string;
  output?: string;
}

export function isJsonOutput(options: VerifyBaseOptions = {}): boolean {
  if (options.json !== undefined) {
    return Boolean(options.json);
  }
  if (options.format !== undefined) {
    return options.format.trim().toLowerCase() === 'json';
  }
  const env = process.env.AISDLC_FORMAT?.trim().toLowerCase() ||
              process.env.AISDLC_OUTPUT?.trim().toLowerCase();
  return env === 'json';
}

export function isSarifOutput(options: VerifyBaseOptions = {}): boolean {
  if (options.format !== undefined) {
    return options.format.trim().toLowerCase() === "sarif";
  }
  if (options.json) {
    return false;
  }
  const env = process.env.AISDLC_FORMAT?.trim().toLowerCase() ||
              process.env.AISDLC_OUTPUT?.trim().toLowerCase();
  return env === "sarif";
}

export interface VerifyJsonPayload<TSummary = Record<string, unknown>, TViolation = unknown> {
  gate: string;
  success: boolean;
  exitCode: number;
  summary: TSummary;
  violations: TViolation[];
  [key: string]: unknown;
}

export interface QualityVerifyOptions extends VerifyBaseOptions {
  policy?: string;
  maxCyclomatic?: number | string;
  maxCognitive?: number | string;
  minMaintainability?: number | string;
  maxLines?: number | string;
  enforceMode?: 'STRICT' | 'PERMISSIVE' | string;
  updateBaseline?: boolean;
  baseline?: string | boolean;
  ratchet?: boolean;
  requireCoverageReport?: boolean;
  skipExternalLinters?: boolean;
  nonInteractive?: boolean;
  noInstallPrompt?: boolean;
  forceExternalLinters?: boolean;
  withMutation?: boolean;
  files?: string[];
}

export interface MutationVerifyOptions extends VerifyBaseOptions {
  policy?: string;
  baseline?: string;
  report?: string;
  engine?: string;
  config?: string;
  mutate?: string;
  incremental?: boolean;
  updateBaseline?: boolean;
  ratchet?: boolean;
  run?: boolean;
}

export function buildFunctionMetricViolations(results: ReturnType<typeof verifyQualityGate>['results']) {
  return results
    .filter((r) => r.status === 'FAIL')
    .flatMap((r) =>
      r.violations.map((v) => ({
        file: r.relPath,
        function: r.functionName,
        metric: 'quality',
        message: v,
        metrics: { loc: r.loc, cyclomatic: r.cyclomatic, cognitive: r.cognitive, maintainability: r.maintainability },
      }))
    );
}

export function buildQualityViolations(result: ReturnType<typeof verifyQualityGate>) {
  const fnViolations = buildFunctionMetricViolations(result.results);
  const untested = (result.untestedFunctions || []).map((u) => ({
    file: u.file,
    function: u.functionName,
    metric: 'unit-test',
    message: `Function [${u.functionName}] lacks direct unit test`,
  }));
  const untestedUi = (result.untestedUiComponents || []).map((c) => ({
    file: c.file,
    component: c.componentName,
    metric: 'ui-test',
    message: `UI component [${c.componentName}] lacks UI/E2E test`,
  }));
  const cov = (result.coverageViolations || []).map((message) => ({ metric: 'coverage', message }));
  const target = (result.targetErrors || []).map((message) => ({ metric: 'target', message }));
  return [...fnViolations, ...untested, ...untestedUi, ...cov, ...target];
}

export function emitQualityJson(result: ReturnType<typeof verifyQualityGate>): void {
  const violations = buildQualityViolations(result);
  const payload: VerifyJsonPayload = {
    gate: 'quality',
    success: result.success,
    exitCode: result.success ? 0 : 1,
    summary: {
      totalFiles: result.totalFiles,
      totalFunctions: result.totalFunctions,
      passCount: result.passCount,
      failCount: result.failCount,
      untestedFunctionsCount: result.untestedFunctions?.length || 0,
      untestedUiComponentsCount: result.untestedUiComponents?.length || 0,
      coverageViolationsCount: result.coverageViolations?.length || 0,
      baselineViolationsCount: result.baselineViolationsCount || 0,
      toleratedViolationsCount: result.toleratedViolationsCount || 0,
      newViolationsCount: result.newViolationsCount || 0,
      baselineUpdated: result.baselineUpdated || false,
    },
    violations,
  };
  console.log(JSON.stringify(payload, null, 2));
}

export function printQualityFailingDetails(failing: ReturnType<typeof verifyQualityGate>['results'], isPermissive: boolean): void {
  const colorFn = isPermissive ? pc.yellow : pc.red;
  const label = isPermissive ? '\n  Detected warnings (PERMISSIVE mode):' : '\n  Detected violations:';
  console.log(colorFn(label));
  const maxToShow = 15;
  for (const f of failing.slice(0, maxToShow)) {
    console.log(`    ${colorFn(isPermissive ? '⚠' : '✖')} ${pc.bold(f.relPath)} [${f.functionName}]: ${f.violations.join(', ')}`);
  }
  if (failing.length > maxToShow) {
    console.log(colorFn(`    ... and ${failing.length - maxToShow} more functions exceeding thresholds.`));
  }
}

export function printCappedGapList(
  heading: string,
  items: Array<{ file: string; label: string }>,
  maxToShow = 15
): void {
  if (items.length === 0) return;
  console.log(pc.red(heading));
  for (const item of items.slice(0, maxToShow)) {
    console.log(`    ${pc.red('✖')} ${pc.bold(item.file)} [${item.label}]`);
  }
  if (items.length > maxToShow) {
    console.log(pc.red(`    ... and ${items.length - maxToShow} more`));
  }
}

export function printQualityTestAndCoverageGaps(result: ReturnType<typeof verifyQualityGate>): void {
  const untested = (result.untestedFunctions || []).map((u) => ({ file: u.file, label: u.functionName }));
  printCappedGapList('\n  Functions lacking unit tests:', untested);
  const untestedUi = (result.untestedUiComponents || []).map((c) => ({ file: c.file, label: c.componentName }));
  printCappedGapList('\n  UI components lacking UI/E2E tests:', untestedUi);
  for (const cv of result.coverageViolations || []) {
    console.log(`    ${pc.red('✖')} ${cv}`);
  }
  for (const err of result.targetErrors || []) {
    console.log(`    ${pc.red('✖')} ${err}`);
  }
}

export function printQualitySummary(result: ReturnType<typeof verifyQualityGate>, isPermissive: boolean): void {
  console.log(`  Analyzed files:         ${pc.bold(String(result.totalFiles))}`);
  console.log(`  Evaluated functions:    ${pc.bold(String(result.totalFunctions))}`);
  console.log(`  Compliant functions:    ${pc.green(String(result.passCount))}`);
  if (result.toleratedViolationsCount && result.toleratedViolationsCount > 0) {
    console.log(`  Tolerated warnings:     ${pc.yellow(String(result.toleratedViolationsCount))} (Ratchet mode)`);
  }
  const failStr = result.failCount > 0 ? (isPermissive ? pc.yellow(String(result.failCount)) : pc.red(String(result.failCount))) : pc.green("0");
  console.log(`  Failing functions:      ${failStr}`);
}

export function printQualityConsole(result: ReturnType<typeof verifyQualityGate>): void {
  const isPermissive = result.policy.enforce_mode === "PERMISSIVE";
  console.log(
    `  Active thresholds:      CC <= ${result.policy.max_cyclomatic} | Cognitive <= ${result.policy.max_cognitive} | MI >= ${result.policy.min_maintainability} | Lines <= ${result.policy.max_function_lines} | Mode: ${result.policy.enforce_mode}`
  );
  printQualitySummary(result, isPermissive);
  if (result.failCount > 0) {
    printQualityFailingDetails(result.results.filter((r) => r.status === "FAIL"), isPermissive);
  }
  printQualityTestAndCoverageGaps(result);
  const tag = isPermissive && result.failCount > 0 ? " (PERMISSIVE mode)" : "";
  console.log(result.success ? pc.green(`\n✔ Release Gate PASSED${tag}\n`) : pc.red("\n✖ Release Gate BLOCKED\n"));
}

export function buildQualityThresholds(options: QualityVerifyOptions) {
  return {
    max_cyclomatic: parseOptionalFiniteNumber(options.maxCyclomatic, '--max-cyclomatic'),
    max_cognitive: parseOptionalFiniteNumber(options.maxCognitive, '--max-cognitive'),
    min_maintainability: parseOptionalFiniteNumber(options.minMaintainability, '--min-maintainability'),
    max_function_lines: parseOptionalFiniteNumber(options.maxLines, '--max-lines'),
    enforce_mode: options.enforceMode,
  };
}

export function runVerifyQuality(options: QualityVerifyOptions = {}): boolean {
  const rootDir = options.root || process.cwd();
  const useJson = isJsonOutput(options);
  if (!options.silent && !useJson) {
    console.log(pc.bold(pc.cyan('\n🔍 [AI-SDLC] Verifying Quality Gate (Complexity & Maintainability)...')));
  }

  const result = verifyQualityGate({
    rootDir,
    policyPath: options.policy,
    thresholds: buildQualityThresholds(options),
    updateBaseline: options.updateBaseline,
    baseline: options.baseline,
    ratchet: options.ratchet,
    requireCoverageReport: options.requireCoverageReport,
    files: options.files,
  });

  if (useJson) {
    emitQualityJson(result);
  } else if (!options.silent) {
    printQualityConsole(result);
  }
  return result.success;
}

export type TraceabilityVerifyOptions = VerifyBaseOptions;

export function buildTraceabilityViolations(result: ReturnType<typeof verifyTraceability>) {
  const orphanViolations = result.orphans.map((o) => ({
    id: o.id,
    title: o.title,
    productStatus: o.productStatus,
    archStatus: o.archStatus,
    testStatus: o.testStatus,
    message: `Orphan requirement [${o.id}]`,
  }));
  const contractViolations = (result.contractAudits || [])
    .filter((c) => c.status !== 'COMPLIANT')
    .map((c) => ({
      id: c.designId,
      method: c.method,
      status: c.status,
      message: `Design contract [${c.designId}] method '${c.method}': ${c.status}`,
    }));
  return [...orphanViolations, ...contractViolations];
}

export function emitTraceabilityJson(result: ReturnType<typeof verifyTraceability>): void {
  const payload: VerifyJsonPayload = {
    gate: 'traceability',
    success: result.success,
    exitCode: result.success ? 0 : 1,
    summary: {
      totalRequirements: result.totalRequirements,
      conformingCount: result.totalRequirements - result.orphanCount,
      orphanCount: result.orphanCount,
      missingContractsCount: result.missingContractsCount || 0,
    },
    violations: buildTraceabilityViolations(result),
  };
  console.log(JSON.stringify(payload, null, 2));
}

export function printMissingContractAudits(result: ReturnType<typeof verifyTraceability>): void {
  const failingContracts = (result.contractAudits || []).filter((c) => c.status !== 'COMPLIANT');
  if (failingContracts.length === 0) return;
  console.log(pc.red('\n  Unfulfilled design contracts (design.md -> src/ & tests/):'));
  for (const c of failingContracts) {
    console.log(`    ${pc.red('✖')} [${c.designId}] ${c.interfaceName ? `${c.interfaceName}.` : ''}${c.method}: ${c.status}`);
  }
}

export function printTraceabilityConsole(result: ReturnType<typeof verifyTraceability>): void {
  console.log(`  Total requirements:     ${pc.bold(String(result.totalRequirements))}`);
  console.log(`  Compliant requirements: ${pc.green(String(result.totalRequirements - result.orphanCount))}`);
  console.log(`  Orphan requirements:    ${result.orphanCount > 0 ? pc.red(String(result.orphanCount)) : pc.green('0')}`);

  if (result.orphanCount > 0) {
    console.log(pc.red('\n  Traceability gaps:'));
    for (const o of result.orphans) {
      console.log(`    ${pc.red('✖')} [${o.id}] Product: ${o.productStatus}, Architecture: ${o.archStatus}, Testing: ${o.testStatus}`);
    }
  }
  printMissingContractAudits(result);
  console.log(result.success ? pc.green('\n✔ 360° Traceability COMPLIANT (100%)\n') : pc.red('\n✖ Traceability BLOCKED\n'));
}

export function runVerifyTraceability(options: TraceabilityVerifyOptions = {}): boolean {
  const rootDir = options.root || process.cwd();
  const useJson = isJsonOutput(options);
  const isSilent = Boolean(options.silent || useJson);
  if (!isSilent) {
    console.log(pc.bold(pc.cyan('\n🔍 [AI-SDLC] Verifying 360° Traceability (Product -> Architecture -> Testing)...')));
  }

  const result = verifyTraceability({ rootDir });

  if (useJson) {
    emitTraceabilityJson(result);
    return result.success;
  }
  if (!options.silent) {
    printTraceabilityConsole(result);
  }
  return result.success;
}

export function emitGovernanceJson(result: ReturnType<typeof verifyTasksGovernance>): void {
  const payload: VerifyJsonPayload = {
    gate: 'governance',
    success: result.success,
    exitCode: result.success ? 0 : 1,
    summary: {
      totalTasks: result.totalTasks,
      verifiedCount: result.verifiedCount,
      unverifiedCount: result.unverifiedCount,
      modeCounts: result.modeCounts,
      riskCounts: result.riskCounts,
    },
    violations: result.violations.map((v) => ({ message: v })),
  };
  console.log(JSON.stringify(payload, null, 2));
}

export function printGovernanceConsole(result: ReturnType<typeof verifyTasksGovernance>): void {
  console.log(`  Total audited tasks:    ${pc.bold(String(result.totalTasks))}`);
  console.log(`  Tasks with verification: ${pc.green(String(result.verifiedCount))}`);
  console.log(`  Tasks without verif.:   ${result.unverifiedCount > 0 ? pc.red(String(result.unverifiedCount)) : pc.green('0')}`);
  console.log(`  Autonomy distribution:`);
  console.log(`    🟢 AUTONOMOUS:         ${result.modeCounts['AUTONOMOUS'] || 0}`);
  console.log(`    🟡 HUMAN_REVIEW_PLAN:   ${result.modeCounts['HUMAN_REVIEW_PLAN'] || 0}`);
  console.log(`    🟠 AMBIGUOUS:           ${result.modeCounts['AMBIGUOUS'] || 0}`);
  console.log(`    🔴 HIGH_RISK_MANUAL:    ${result.modeCounts['HIGH_RISK_MANUAL'] || 0}`);

  if (result.violations.length > 0) {
    console.log(pc.red('\n  Governance violations:'));
    for (const v of result.violations) {
      console.log(`    ${pc.red('✖')} ${v}`);
    }
  }
  console.log(result.success ? pc.green('\n✔ Tasks Governance COMPLIANT\n') : pc.red('\n✖ Tasks Governance BLOCKED\n'));
}

export type GovernanceVerifyOptions = VerifyBaseOptions;

export function runVerifyGovernance(options: GovernanceVerifyOptions = {}): boolean {
  const rootDir = options.root || process.cwd();
  const useJson = isJsonOutput(options);
  const isSilent = Boolean(options.silent || useJson);
  if (!isSilent) {
    console.log(pc.bold(pc.cyan('\n🔍 [AI-SDLC] Verifying Tasks Governance and Autonomy Classification...')));
  }

  const result = verifyTasksGovernance({ rootDir });

  if (useJson) {
    emitGovernanceJson(result);
    return result.success;
  }
  if (!options.silent) {
    printGovernanceConsole(result);
  }
  return result.success;
}

export interface TestingVerifyOptions extends VerifyBaseOptions {
  enforceVerificationEvidence?: boolean;
}

export function formatReqTestingViolationMsg(r: ReturnType<typeof verifyTestingCoverage>['requirements'][number]): string {
  if (r.missingVariants && r.missingVariants.length > 0) {
    return `Requirement [${r.id}] missing BDD variant categories: ${r.missingVariants.join(', ')}`;
  }
  return `Requirement without verifiable test [${r.id}]`;
}

export function mapReqViolations(requirements: ReturnType<typeof verifyTestingCoverage>['requirements']) {
  return requirements
    .filter((r) => r.status !== 'VERIFICADO_CON_PRUEBA')
    .map((r) => ({
      type: 'REQUIREMENT',
      id: r.id,
      title: r.title,
      file: r.file,
      missingVariants: r.missingVariants,
      message: formatReqTestingViolationMsg(r),
    }));
}

export function mapTaskViolations(tasks: ReturnType<typeof verifyTestingCoverage>['tasks']) {
  return tasks
    .filter((t) => t.status !== 'VERIFICADO_CON_PRUEBA')
    .map((t) => ({
      type: 'TASK',
      id: t.id,
      title: t.title,
      file: t.file,
      message: `Task without test verification [${t.id}]`,
    }));
}

export function mapFlowViolations(flows: ReturnType<typeof verifyTestingCoverage>['useCaseFlows']) {
  return (flows || [])
    .filter((u) => u.status !== 'VERIFICADO_CON_PRUEBA')
    .map((u) => ({
      type: 'USE_CASE_FLOW',
      id: u.id,
      file: u.file,
      missingFlows: u.missingFlows,
      message: `Use Case [${u.id}] missing tests for flows: ${u.missingFlows.join(', ')}`,
    }));
}

export function mapEvidenceViolations(diags: ReturnType<typeof verifyTestingCoverage>['verificationEvidenceDiagnostics']) {
  return (diags || []).map((d) => ({
    type: 'VERIFICATION_EVIDENCE',
    code: d.code,
    severity: d.severity,
    file: d.file,
    ...(d.field ? { field: d.field } : {}),
    message: d.message,
  }));
}

export function buildTestingViolations(result: ReturnType<typeof verifyTestingCoverage>) {
  const cucumber = result.cucumberExecution;
  const cucumberViolations = cucumber && !cucumber.passed
    ? [{
        type: 'CUCUMBER_EXECUTION',
        failedScenarios: cucumber.failedScenarios,
        attestationErrors: cucumber.attestationErrors,
        message: cucumber.attestationErrors?.length
          ? `Cucumber execution/attestation failed: ${cucumber.attestationErrors.join('; ')}`
          : `Cucumber execution failed (${cucumber.failedScenarios} failed scenarios)`,
      }]
    : [];

  return [
    ...mapReqViolations(result.requirements),
    ...mapTaskViolations(result.tasks),
    ...mapFlowViolations(result.useCaseFlows),
    ...cucumberViolations,
    ...mapEvidenceViolations(result.verificationEvidenceDiagnostics),
  ];
}

export function emitTestingJson(result: ReturnType<typeof verifyTestingCoverage>): void {
  const payload: VerifyJsonPayload = {
    gate: 'testing',
    success: result.success,
    exitCode: result.success ? 0 : 1,
    summary: {
      totalRequirements: result.totalRequirements,
      passedRequirements: result.passedRequirements,
      failedRequirements: result.failedRequirements,
      totalTasks: result.totalTasks,
      passedTasks: result.passedTasks,
      failedTasks: result.failedTasks,
      failedUseCaseFlows: result.failedUseCaseFlows || 0,
      verificationEvidenceViolations: result.verificationEvidenceDiagnostics?.length || 0,
    },
    violations: buildTestingViolations(result),
  };
  console.log(JSON.stringify(payload, null, 2));
}

export function printVerificationEvidenceFailures(
  diags: ReturnType<typeof verifyTestingCoverage>['verificationEvidenceDiagnostics']
): void {
  for (const d of diags || []) {
    const fieldSuffix = d.field ? ` (${d.field})` : '';
    console.log(`    ${pc.red('✖')} [${d.code}] ${d.file}${fieldSuffix}: ${d.message}`);
  }
}

export function printTestingFailures(result: ReturnType<typeof verifyTestingCoverage>): void {
  for (const r of result.requirements.filter((req) => req.status !== 'VERIFICADO_CON_PRUEBA')) {
    const varHint = r.missingVariants?.length ? ` [Missing BDD variants: ${r.missingVariants.join(', ')}]` : '';
    console.log(`    ${pc.red('✖')} [Requirement: ${r.id}] ${r.title} (${r.file})${varHint}`);
  }
  for (const t of result.tasks.filter((tsk) => tsk.status !== 'VERIFICADO_CON_PRUEBA')) {
    console.log(`    ${pc.red('✖')} [Task: ${t.id}] ${t.title} (${t.file})`);
  }
  for (const u of (result.useCaseFlows || []).filter((uc) => uc.status !== 'VERIFICADO_CON_PRUEBA')) {
    console.log(`    ${pc.red('✖')} [Use Case Flows: ${u.id}] Missing tests for: ${u.missingFlows.join(', ')} (${u.file})`);
  }
  if (result.cucumberExecution && !result.cucumberExecution.passed) {
    const errs = result.cucumberExecution.attestationErrors?.join('; ');
    const detail = errs ? ` (${errs})` : ` (${result.cucumberExecution.failedScenarios} failed scenarios)`;
    console.log(`    ${pc.red('✖')} [Cucumber Execution] BDD execution failed${detail}`);
  }
  printVerificationEvidenceFailures(result.verificationEvidenceDiagnostics);
}

export function printTestingConsole(result: ReturnType<typeof verifyTestingCoverage>): void {
  console.log(`  Verified requirements:  ${pc.green(`${result.passedRequirements}/${result.totalRequirements}`)}`);
  console.log(`  Verified tasks:         ${pc.green(`${result.passedTasks}/${result.totalTasks}`)}`);

  const cucumberFailed = Boolean(result.cucumberExecution && !result.cucumberExecution.passed);
  const evidenceFailed = Boolean(result.verificationEvidenceDiagnostics && result.verificationEvidenceDiagnostics.length > 0);
  if (result.failedRequirements > 0 || result.failedTasks > 0 || (result.failedUseCaseFlows || 0) > 0 || cucumberFailed || evidenceFailed) {
    console.log(pc.red('\n  Items lacking executable tests:'));
    printTestingFailures(result);
  }
  console.log(result.success ? pc.green('\n✔ Test Coverage COMPLIANT (100%)\n') : pc.red('\n✖ Test Coverage INSUFFICIENT\n'));
}

export function runVerifyTesting(options: TestingVerifyOptions = {}): boolean {
  const rootDir = options.root || process.cwd();
  const useJson = isJsonOutput(options);
  const isSilent = Boolean(options.silent || useJson);
  if (!isSilent) {
    console.log(pc.bold(pc.cyan('\n🔍 [AI-SDLC] Verifying Test Coverage in Requirements and Tasks...')));
  }

  const result = verifyTestingCoverage({
    rootDir,
    enforceVerificationEvidence: options.enforceVerificationEvidence ?? true,
  });

  if (useJson) {
    emitTestingJson(result);
    return result.success;
  }
  if (!options.silent) {
    printTestingConsole(result);
  }
  return result.success;
}

export interface LicenseVerifyOptions extends VerifyBaseOptions {
  vuln?: boolean;
  policy?: string;
  manifest?: string;
  dynamic?: boolean;
  tool?: 'native' | 'license-checker' | 'trivy' | 'syft';
  depth?: 'direct' | 'transitive';
  sbom?: boolean | string;
  sbomInput?: string;
  notices?: boolean | string;
  nonInteractive?: boolean;
  noInstallPrompt?: boolean;
  ci?: boolean;
}

export function buildLicenseVulnerabilityViolations(result: ReturnType<typeof verifyLicenses>) {
  if (result.success) return [];
  const vulnViolations = (result.vulnerabilities || []).map((v) => ({
    package: v.packageName,
    version: v.installedVersion,
    vulnerabilityId: v.id,
    severity: v.severity,
    category: 'VULNERABILITY',
    message: `[${v.severity}] ${v.id} in ${v.packageName}@${v.installedVersion}`,
  }));
  if (result.violations.length === 0 && vulnViolations.length === 0) {
    return (result.warnings || []).map((w) => ({
      category: 'TOOL_OR_POLICY',
      message: w,
    }));
  }
  return vulnViolations;
}

export function buildLicensesSummary(result: ReturnType<typeof verifyLicenses>) {
  return {
    totalEvaluated: result.totalEvaluated,
    permittedCount: result.permittedCount,
    violationsCount: result.violations.length,
    ...(result.vulnerabilities !== undefined ? { vulnerabilitiesCount: result.vulnerabilities.length } : {}),
    ...(result.vulnerabilitiesSkipped !== undefined ? { vulnerabilitiesSkipped: result.vulnerabilitiesSkipped } : {}),
  };
}

export function emitLicensesJson(result: ReturnType<typeof verifyLicenses>): void {
  const licenseViolations = result.violations.map((v) => ({
    package: v.packageName,
    version: v.version,
    license: v.license,
    category: v.category,
    message: v.reason,
  }));
  const payload: VerifyJsonPayload = {
    gate: 'licenses',
    success: result.success,
    exitCode: result.success ? 0 : 1,
    summary: buildLicensesSummary(result),
    violations: [...licenseViolations, ...buildLicenseVulnerabilityViolations(result)],
    ...(result.vulnerabilities?.length ? { vulnerabilities: result.vulnerabilities } : {}),
    ...(result.warnings?.length ? { warnings: result.warnings } : {}),
    artifacts: { sbomPath: result.sbomPath, noticesPath: result.noticesPath },
  };
  console.log(JSON.stringify(payload, null, 2));
}

export function printDetectedVulnerabilities(vulnerabilities?: Array<{ severity: string; id: string; packageName: string; installedVersion: string; cvssV3Score?: number; primaryUrl?: string }>): void {
  if (!vulnerabilities || vulnerabilities.length === 0) return;
  console.log(pc.yellow('\n  Detected package vulnerabilities (CVE/GHSA):'));
  for (const v of vulnerabilities) {
    console.log(`    ${pc.red('✖')} [${v.severity}] [${v.id}] ${v.packageName}@${v.installedVersion} (CVSS: ${v.cvssV3Score ?? 'N/A'}): ${v.primaryUrl || ''}`);
  }
}

export function printLicenseArtifacts(sbomPath?: string, noticesPath?: string): void {
  if (sbomPath) console.log(`  CycloneDX SBOM generated: ${pc.cyan(sbomPath)}`);
  if (noticesPath) console.log(`  Legal notices generated:  ${pc.cyan(noticesPath)}`);
}

export function printLicenseViolations(violations: Array<{ category: string; packageName: string; license: string; reason: string }>): void {
  if (violations.length === 0) return;
  console.log(pc.red('\n  Detected license violations:'));
  for (const v of violations) {
    console.log(`    ${pc.red('✖')} [${v.category}] ${v.packageName} (${v.license}): ${v.reason}`);
  }
}

export function printLicensesConsole(result: ReturnType<typeof verifyLicenses>): void {
  console.log(`  Evaluated dependencies:   ${pc.bold(String(result.totalEvaluated))}`);
  console.log(`  Compliant dependencies:   ${pc.green(String(result.permittedCount))}`);
  console.log(`  License violations:       ${result.violations.length > 0 ? pc.red(String(result.violations.length)) : pc.green('0')}`);
  printLicenseArtifacts(result.sbomPath, result.noticesPath);
  printLicenseViolations(result.violations);
  if (result.vulnerabilitiesSkipped) {
    console.log(pc.gray('  Vulnerabilities (CVE/GHSA): skipped (Trivy not installed in environment; enforced in CI)'));
  } else {
    printDetectedVulnerabilities(result.vulnerabilities);
  }
  console.log(result.success ? pc.green('\n✔ OSS License Governance COMPLIANT\n') : pc.red('\n✖ OSS License Governance BLOCKED\n'));
}

export function resolveOptionalArtifactFlag(
  flag: boolean | string | undefined
): { enabled?: boolean; filePath?: string } {
  if (flag === undefined) return {};
  const filePath = typeof flag === 'string' && flag.trim().length > 0 ? flag : undefined;
  return { enabled: Boolean(filePath || flag === true), filePath };
}

export function buildLicenseVerifyInput(options: LicenseVerifyOptions, rootDir: string) {
  const sbom = resolveOptionalArtifactFlag(options.sbom);
  const notices = resolveOptionalArtifactFlag(options.notices);
  return {
    rootDir,
    policyPath: options.policy,
    manifestPath: options.manifest,
    dynamic: options.dynamic,
    tool: options.tool,
    depth: options.depth,
    generateSbom: sbom.enabled,
    sbomPath: sbom.filePath,
    sbomInputPath: options.sbomInput,
    generateNotices: notices.enabled,
    noticesPath: notices.filePath,
    scanVulnerabilities: options.vuln !== undefined ? Boolean(options.vuln) : undefined,
    nonInteractive: options.nonInteractive,
    noInstallPrompt: options.noInstallPrompt,
    ci: options.ci,
    confirmInstall: createTtyConfirmInstall(),
  };
}

export function finalizeLicensesOutput(
  result: ReturnType<typeof verifyLicenses>,
  options: LicenseVerifyOptions,
  useJson: boolean
): boolean {
  if (result.warnings && result.warnings.length > 0 && !options.silent) {
    for (const warning of result.warnings) {
      process.stderr.write(`[SBOM WARNING] ${warning}\n`);
    }
  }
  if (useJson) {
    emitLicensesJson(result);
  } else if (!options.silent) {
    printLicensesConsole(result);
  }
  return result.success;
}

export function runVerifyLicenses(options: LicenseVerifyOptions = {}): boolean {
  const rootDir = options.root || process.cwd();
  const useJson = isJsonOutput(options);
  if (!options.silent && !useJson) {
    console.log(pc.bold(pc.cyan('\n🔍 [AI-SDLC] Verifying Open Source License Compliance (SCA)...')));
  }
  const result = verifyLicenses(buildLicenseVerifyInput(options, rootDir));
  return finalizeLicensesOutput(result, options, useJson);
}

export async function runVerifyLicensesAsync(options: LicenseVerifyOptions = {}): Promise<boolean> {
  const rootDir = options.root || process.cwd();
  const useJson = isJsonOutput(options);
  if (!options.silent && !useJson) {
    console.log(pc.bold(pc.cyan('\n🔍 [AI-SDLC] Verifying Open Source License Compliance (SCA)...')));
  }
  const result = await verifyLicensesAsync(buildLicenseVerifyInput(options, rootDir));
  return finalizeLicensesOutput(result, options, useJson);
}

export type PdacVerifyOptions = VerifyBaseOptions;

export function buildPdacViolations(result: ReturnType<typeof verifyPdacGraph>) {
  const drifts = result.drifts.map((d) => ({
    sourceId: d.sourceId,
    targetId: d.targetId,
    sourceFile: d.sourceFile,
    expectedDigest: d.expectedDigest,
    actualDigest: d.actualDigest,
    message: `Cryptographic drift in ${d.sourceFile} citing ${d.targetId}`,
  }));
  const unresolved = (result.unresolvedCitations || []).map((u) => ({
    sourceId: u.sourceFile,
    targetId: u.targetId,
    sourceFile: u.sourceFile,
    message: `Unresolved citation in ${u.sourceFile} citing non-existent artifact '${u.targetId}'`,
  }));
  const anchors = (result.invalidAnchors || []).map((a) => ({
    sourceId: a.sourceFile,
    targetId: a.targetId,
    sourceFile: a.sourceFile,
    message: a.reason,
  }));
  return [...drifts, ...unresolved, ...anchors];
}

export function emitPdacJson(result: ReturnType<typeof verifyPdacGraph>): void {
  const payload: VerifyJsonPayload = {
    gate: 'pdac',
    success: result.success,
    exitCode: result.success ? 0 : 1,
    summary: {
      totalNodes: result.totalNodes,
      totalEdges: result.totalEdges,
      driftCount: result.drifts.length,
      unresolvedCount: result.unresolvedCount || 0,
      invalidAnchorCount: result.invalidAnchors?.length || 0,
    },
    violations: buildPdacViolations(result),
  };
  console.log(JSON.stringify(payload, null, 2));
}

export function printDrifts(drifts: ReturnType<typeof verifyPdacGraph>['drifts']): void {
  if (drifts.length === 0) return;
  console.log(pc.red('\n  Detected drifts (Status: STALE):'));
  for (const d of drifts) {
    console.log(`    ${pc.red('✖')} In ${d.sourceFile} citing ${d.targetId}: misaligned digest.`);
  }
}

export function printUnresolved(unresolved: ReturnType<typeof verifyPdacGraph>['unresolvedCitations']): void {
  if (!unresolved || unresolved.length === 0) return;
  console.log(pc.red('\n  Unresolved citations:'));
  for (const u of unresolved) {
    console.log(`    ${pc.red('✖')} In ${u.sourceFile}: references non-existent artifact '${u.targetId}'.`);
  }
}

export function printInvalidAnchors(anchors: ReturnType<typeof verifyPdacGraph>['invalidAnchors']): void {
  if (!anchors || anchors.length === 0) return;
  console.log(pc.red('\n  Invalid anchors:'));
  for (const a of anchors) {
    console.log(`    ${pc.red('✖')} In ${a.sourceFile}: ${a.reason}`);
  }
}

export function printPdacConsole(result: ReturnType<typeof verifyPdacGraph>): void {
  console.log(`  PDaC baseline nodes:    ${pc.bold(String(result.totalNodes))}`);
  console.log(`  Evaluated citations:    ${pc.bold(String(result.totalEdges))}`);
  console.log(`  Cryptographic drifts:   ${result.drifts.length > 0 ? pc.red(String(result.drifts.length)) : pc.green('0')}`);
  if (result.unresolvedCount && result.unresolvedCount > 0) {
    console.log(`  Unresolved citations:   ${pc.red(String(result.unresolvedCount))}`);
  }
  if (result.invalidAnchors && result.invalidAnchors.length > 0) {
    console.log(`  Invalid anchors:        ${pc.red(String(result.invalidAnchors.length))}`);
  }

  printDrifts(result.drifts);
  printUnresolved(result.unresolvedCitations);
  printInvalidAnchors(result.invalidAnchors);

  console.log(result.success ? pc.green('\n✔ PDaC Graph Free of Drift and Fully Verified\n') : pc.red('\n✖ PDaC Verification Failed (Drift, Unresolved Citations, or Invalid Anchors)\n'));
}

export function runVerifyPdac(options: PdacVerifyOptions = {}): boolean {
  const rootDir = options.root || process.cwd();
  const useJson = isJsonOutput(options);
  const isSilent = Boolean(options.silent || useJson);
  if (!isSilent) {
    console.log(pc.bold(pc.cyan('\n🔍 [AI-SDLC] Verifying PDaC Graph and Cryptographic Drift (SHA-256)...')));
  }

  const result = verifyPdacGraph({ rootDir });

  if (useJson) {
    emitPdacJson(result);
    return result.success;
  }
  if (!options.silent) {
    printPdacConsole(result);
  }
  return result.success;
}

export interface SchemasVerifyOptions extends VerifyBaseOptions {
  path?: string;
}

export function emitSchemasJson(result: ReturnType<typeof verifyArtifactsSchemas>): void {
  const payload: VerifyJsonPayload = {
    gate: 'schemas',
    success: result.success,
    exitCode: result.success ? 0 : 1,
    summary: {
      totalEvaluated: result.totalEvaluated,
      validCount: result.validCount,
      invalidCount: result.invalidCount,
    },
    violations: result.violations.map((v) => ({
      file: v.filePath,
      id: v.id,
      schemaId: v.schemaId,
      property: v.property,
      message: v.message,
    })),
  };
  console.log(JSON.stringify(payload, null, 2));
}

export function printSchemasConsole(result: ReturnType<typeof verifyArtifactsSchemas>): void {
  console.log(`  Evaluated artifacts:    ${pc.bold(String(result.totalEvaluated))}`);
  console.log(`  Compliant artifacts:    ${pc.green(String(result.validCount))}`);
  console.log(`  Schema violations:      ${result.invalidCount > 0 ? pc.red(String(result.invalidCount)) : pc.green('0')}`);

  if (result.violations.length > 0) {
    console.log(pc.red('\n  Detected JSON schema violations:'));
    for (const v of result.violations) {
      console.log(`    ${pc.red('✖')} [${v.id || v.filePath}] (${v.schemaId || 'schema'}): ${v.message}`);
    }
  }
  console.log(result.success ? pc.green('\n✔ Artifact Schemas COMPLIANT (100%)\n') : pc.red('\n✖ Artifact Schemas BLOCKED\n'));
}

export function runVerifySchemas(options: SchemasVerifyOptions = {}): boolean {
  const rootDir = options.root || process.cwd();
  const useJson = isJsonOutput(options);
  const isSilent = Boolean(options.silent || useJson);
  if (!isSilent) {
    console.log(pc.bold(pc.cyan('\n🔍 [AI-SDLC] Verifying JSON Schemas Compliance (Draft 2020-12)...')));
  }

  const result = verifyArtifactsSchemas({ rootDir, targetPath: options.path });

  if (useJson) {
    emitSchemasJson(result);
    return result.success;
  }
  if (!options.silent) {
    printSchemasConsole(result);
  }
  return result.success;
}

export interface FrictionVerifyOptions extends VerifyBaseOptions {
  change?: string;
  diffFiles?: string[];
}

export function emitFrictionJson(result: ReturnType<typeof verifyProgressiveFriction>): void {
  const violations = [
    ...result.bypassedRules.map((rule) => ({ type: 'ANTI_BYPASS', message: rule })),
    ...result.errors.map((err) => ({ type: 'PROFILE_ERROR', message: err })),
  ];
  const payload: VerifyJsonPayload = {
    gate: 'friction',
    success: result.success,
    exitCode: result.success ? 0 : 1,
    summary: {
      profile: result.profile,
      evaluatedFilesCount: result.evaluatedFiles.length,
      bypassed: result.bypassed,
    },
    violations,
  };
  console.log(JSON.stringify(payload, null, 2));
}

export function printFrictionConsole(result: ReturnType<typeof verifyProgressiveFriction>): void {
  console.log(`  Detected profile:        ${pc.magenta(result.profile)}`);
  console.log(`  Evaluated files:         ${pc.bold(String(result.evaluatedFiles.length))}`);
  if (result.bypassedRules.length > 0) {
    console.log(pc.red('\n  Anti-Bypass violations detected:'));
    for (const rule of result.bypassedRules) {
      console.log(`    ${pc.red('✖')} ${rule}`);
    }
  }
  if (result.errors.length > 0) {
    console.log(pc.red('\n  Profile validation errors:'));
    for (const err of result.errors) {
      console.log(`    ${pc.red('✖')} ${err}`);
    }
  }
  console.log(
    result.success
      ? pc.green('\n✔ Progressive Friction COMPLIANT (EXIT 0)\n')
      : pc.red('\n✖ Progressive Friction BLOCKED (EXIT 1)\n')
  );
}

export function runVerifyFriction(options: FrictionVerifyOptions = {}): boolean {
  const rootDir = options.root || process.cwd();
  const useJson = isJsonOutput(options);
  const isSilent = Boolean(options.silent || useJson);
  if (!isSilent) {
    console.log(pc.bold(pc.cyan('\n🛡️  [AI-SDLC] Verifying Progressive Friction and Anti-Bypass Guardrails...')));
  }

  const result = verifyProgressiveFriction({
    rootDir,
    changeId: options.change,
    diffFiles: options.diffFiles,
  });

  if (useJson) {
    emitFrictionJson(result);
    return result.success;
  }
  if (!options.silent) {
    printFrictionConsole(result);
  }
  return result.success;
}

export interface DuplicatesVerifyOptions extends VerifyBaseOptions {
  similarity?: number | string;
}

export function emitDuplicatesJson(result: ReturnType<typeof verifyArtifactDuplicates>): void {
  const payload: VerifyJsonPayload = {
    gate: 'duplicates',
    success: result.success,
    exitCode: result.success ? 0 : 1,
    summary: {
      totalRequirements: result.totalRequirements,
      errorCount: result.errorCount,
      warningCount: result.warningCount,
    },
    violations: result.issues.map((i) => ({
      type: i.type,
      severity: i.severity,
      id: i.id,
      file: i.file,
      conflictingId: i.conflictingId,
      message: i.message,
    })),
  };
  console.log(JSON.stringify(payload, null, 2));
}

export function printDuplicatesConsole(result: ReturnType<typeof verifyArtifactDuplicates>): void {
  console.log(`  Evaluated requirements:  ${pc.bold(String(result.totalRequirements))}`);
  console.log(`  Duplication errors:      ${result.errorCount > 0 ? pc.red(String(result.errorCount)) : pc.green('0')}`);
  console.log(`  Warnings:                ${result.warningCount > 0 ? pc.yellow(String(result.warningCount)) : pc.green('0')}`);

  if (result.issues.length > 0) {
    console.log(pc.red('\n  Detected issues:'));
    for (const issue of result.issues) {
      const icon = issue.severity === 'ERROR' ? pc.red('✖') : pc.yellow('⚠');
      const badge = issue.severity === 'ERROR' ? pc.red(`[${issue.type}]`) : pc.yellow(`[${issue.type}]`);
      console.log(`    ${icon} ${badge} [${issue.id}] in ${issue.file}: ${issue.message}`);
    }
  }
  console.log(
    result.success
      ? pc.green('\n✔ Duplicates Verification COMPLIANT (0 Collisions)\n')
      : pc.red('\n✖ Duplicates Verification BLOCKED (Collisions Detected)\n')
  );
}

export function runVerifyDuplicates(options: DuplicatesVerifyOptions = {}): boolean {
  const rootDir = options.root || process.cwd();
  const similarityThreshold = parseOptionalFiniteNumber(options.similarity, '--similarity');
  const useJson = isJsonOutput(options);
  const isSilent = Boolean(options.silent || useJson);

  if (!isSilent) {
    console.log(pc.bold(pc.cyan('\n🔍 [AI-SDLC] Verifying Duplicate Requirements and Redundancy (Shift-Left Pre-Flight)...')));
  }

  const result = verifyArtifactDuplicates({
    rootDir,
    titleSimilarityThreshold: similarityThreshold,
  });

  if (useJson) {
    emitDuplicatesJson(result);
    return result.success;
  }
  if (!options.silent) {
    printDuplicatesConsole(result);
  }
  return result.success;
}

export interface SecretVerifyCliOptions extends VerifyBaseOptions {
  diff?: boolean;
  base?: string;
  gitleaks?: boolean;
  entropy?: number | string;
}

export function emitSecretsJson(result: ReturnType<typeof verifySecrets>): void {
  const payload: VerifyJsonPayload = {
    gate: 'secrets',
    success: result.success,
    exitCode: result.success ? 0 : 4,
    summary: {
      totalFilesScanned: result.totalFilesScanned,
      findingsCount: result.findingsCount,
      scannedWithGitleaks: result.scannedWithGitleaks,
    },
    violations: result.findings.map((f) => ({
      ruleId: f.ruleId,
      file: f.relPath,
      line: f.lineNumber,
      type: f.type,
      maskedMatch: f.maskedMatch,
      message: f.message,
    })),
  };
  console.log(JSON.stringify(payload, null, 2));
}

export function printSecretsConsole(result: ReturnType<typeof verifySecrets>): void {
  console.log(`  Analyzed files:          ${pc.bold(String(result.totalFilesScanned))}`);
  console.log(`  Credential leaks:        ${result.findingsCount > 0 ? pc.red(String(result.findingsCount)) : pc.green('0')}`);
  console.log(`  Native Gitleaks engine:  ${result.scannedWithGitleaks ? pc.cyan('Active / Integrated') : pc.dim('Deterministic Scanner (@aisdlc/core)')}`);

  if (result.findings.length > 0) {
    console.log(pc.red('\n  Detected exposed credentials:'));
    for (const f of result.findings) {
      console.log(`    ${pc.red('✖')} [${f.ruleId}] ${pc.bold(`${f.relPath}:${f.lineNumber}`)}: ${f.maskedMatch} - ${f.message}`);
    }
  }
  console.log(result.success ? pc.green('\n✔ Secrets Detection COMPLIANT (0 Credential Leaks)\n') : pc.red('\n✖ Secrets Detection BLOCKED (Exit Code 4: Exposed Secret)\n'));
}

export function emitSecretsSarif(result: ReturnType<typeof verifySecrets>, output?: string): void {
  const doc = generateSecuritySarifReport({ secretsResult: result });
  if (output) {
    writeSecuritySarifReport(output, doc);
  } else {
    console.log(serializeSarifDocument(doc));
  }
}

export function handleSecretsOutput(
  result: ReturnType<typeof verifySecrets>,
  options: SecretVerifyCliOptions,
  useSarif: boolean,
  useJson: boolean
): boolean {
  if (useSarif || options.output) {
    emitSecretsSarif(result, options.output);
    return result.success;
  }
  if (useJson) {
    emitSecretsJson(result);
    return result.success;
  }
  if (!options.silent) {
    printSecretsConsole(result);
  }
  return result.success;
}

export function runVerifySecrets(options: SecretVerifyCliOptions = {}): boolean {
  const rootDir = options.root || process.cwd();
  const entropyThreshold = parseOptionalFiniteNumber(options.entropy, '--entropy');
  const useJson = isJsonOutput(options);
  const useSarif = isSarifOutput(options);

  if (!options.silent && !useJson && !useSarif) {
    console.log(pc.bold(pc.cyan("\n🔐 [AI-SDLC] Verifying Deterministic Secrets and Credentials Detection (Gitleaks Gate)...")));
  }

  const result = verifySecrets({
    rootDir,
    diff: options.diff,
    baseBranch: options.base,
    gitleaks: options.gitleaks,
    entropyThreshold,
  });

  return handleSecretsOutput(result, options, useSarif, useJson);
}

export interface SastVerifyCliOptions extends VerifyBaseOptions {
  semgrep?: boolean;
  minSeverity?: string;
  sarif?: string[];
  orchestrate?: boolean;
  nonInteractive?: boolean;
  noInstallPrompt?: boolean;
  ci?: boolean;
}

export function emitSastJson(result: ReturnType<typeof verifySast>): void {
  const payload: VerifyJsonPayload = {
    gate: 'sast',
    success: result.success,
    exitCode: result.success ? 0 : 1,
    summary: {
      totalFilesScanned: result.totalFilesScanned,
      violationsCount: result.violationsCount,
    },
    violations: result.violations.map((v) => ({
      ruleId: v.ruleId,
      file: v.relPath,
      line: v.lineNumber,
      type: v.type,
      severity: v.severity,
      message: v.message,
    })),
    ...(result.warnings?.length ? { warnings: result.warnings } : {}),
  };
  console.log(JSON.stringify(payload, null, 2));
}

export function printSastConsole(result: ReturnType<typeof verifySast>): void {
  console.log(`  Evaluated files:         ${pc.bold(String(result.totalFilesScanned))}`);
  console.log(`  SAST vulnerabilities:    ${result.violationsCount > 0 ? pc.red(String(result.violationsCount)) : pc.green('0')}`);

  if (result.violations.length > 0) {
    console.log(pc.red('\n  Detected vulnerabilities:'));
    for (const v of result.violations) {
      console.log(`    ${pc.red('✖')} [${v.severity}] [${v.ruleId}] ${pc.bold(`${v.relPath}:${v.lineNumber}`)}: ${v.message}`);
    }
  }
  console.log(result.success ? pc.green('\n✔ SAST Analysis COMPLIANT (0 Critical Vulnerabilities)\n') : pc.red('\n✖ SAST Analysis BLOCKED (Vulnerabilities Detected)\n'));
}

export function emitSastSarif(result: ReturnType<typeof verifySast>, output?: string): void {
  const doc = generateSecuritySarifReport({ sastResult: result });
  if (output) {
    writeSecuritySarifReport(output, doc);
  } else {
    console.log(serializeSarifDocument(doc));
  }
}

export function handleSastOutput(
  result: ReturnType<typeof verifySast>,
  options: SastVerifyCliOptions,
  useSarif: boolean,
  useJson: boolean
): boolean {
  if (useSarif || options.output) {
    emitSastSarif(result, options.output);
    return result.success;
  }
  if (useJson) {
    emitSastJson(result);
    return result.success;
  }
  if (!options.silent) {
    for (const warning of result.warnings ?? []) {
      process.stderr.write(`[SAST WARNING] ${warning}\n`);
    }
    printSastConsole(result);
  }
  return result.success;
}

export function executeSastWithGuard(
  rootDir: string,
  options: SastVerifyCliOptions,
  useSarif: boolean,
  useJson: boolean
): boolean {
  try {
    const result = verifySast({
      rootDir,
      semgrep: options.semgrep,
      minSeverity: options.minSeverity as SastSeverity,
      sarifPaths: options.sarif,
    });
    return handleSastOutput(result, options, useSarif, useJson);
  } catch (err) {
    if (err instanceof SarifIngestionError) {
      if (!options.silent) console.error(pc.red(`✖ ${err.message}`));
      return false;
    }
    throw err;
  }
}

export function runVerifySast(options: SastVerifyCliOptions = {}): boolean {
  const rootDir = options.root || process.cwd();
  const useJson = isJsonOutput(options);
  const useSarif = isSarifOutput(options);

  if (!options.silent && !useJson && !useSarif) {
    console.log(pc.bold(pc.cyan("\n🛡️  [AI-SDLC] Verifying Shift-Left SAST Security (Injections & OWASP Top 10)...")));
  }
  return executeSastWithGuard(rootDir, options, useSarif, useJson);
}

export function buildSastAsyncInput(rootDir: string, options: SastVerifyCliOptions) {
  return {
    rootDir,
    semgrep: options.semgrep,
    minSeverity: options.minSeverity as SastSeverity,
    sarifPaths: options.sarif,
    orchestrate: options.orchestrate,
    nonInteractive: options.nonInteractive,
    noInstallPrompt: options.noInstallPrompt,
    ci: options.ci,
    confirmInstall: createTtyConfirmInstall(),
  };
}

export async function runVerifySastAsync(options: SastVerifyCliOptions = {}): Promise<boolean> {
  const rootDir = options.root || process.cwd();
  const useJson = isJsonOutput(options);
  const useSarif = isSarifOutput(options);
  if (!options.silent && !useJson && !useSarif) {
    console.log(pc.bold(pc.cyan("\n🛡️  [AI-SDLC] Verifying Shift-Left SAST Security (Injections & OWASP Top 10)...")));
  }
  try {
    const result = await verifySastAsync(buildSastAsyncInput(rootDir, options));
    return handleSastOutput(result, options, useSarif, useJson);
  } catch (err) {
    if (err instanceof SarifIngestionError) {
      if (!options.silent) console.error(pc.red(`✖ ${err.message}`));
      return false;
    }
    throw err;
  }
}

export interface SecurityVerifyCliOptions extends VerifyBaseOptions {
  diff?: boolean;
  base?: string;
  gitleaks?: boolean;
  semgrep?: boolean;
  entropy?: number | string;
  minSeverity?: string;
  orchestrate?: boolean;
  nonInteractive?: boolean;
  noInstallPrompt?: boolean;
  ci?: boolean;
}

export function buildExpiredSuppressionViolations(suppressions: SecuritySuppression[]) {
  return suppressions
    .filter((s) => s.status === 'expired')
    .map((s) => ({
      type: 'EXPIRED_SUPPRESSION',
      ruleId: s.ruleId || 'SUPPRESSION',
      file: s.filePath,
      line: s.lineNumber,
      message: `Expired security suppression (${s.expires || 'unknown date'}): ${s.reason || 'no reason'}`,
    }));
}

export function buildSecurityViolations(
  resultSecrets: ReturnType<typeof verifySecrets>,
  resultSast: ReturnType<typeof verifySast>
) {
  const secretViolations = resultSecrets.findings.map((f) => ({
    type: 'SECRET',
    ruleId: f.ruleId,
    file: f.relPath,
    line: f.lineNumber,
    message: f.message,
  }));
  const sastViolations = resultSast.violations.map((v) => ({
    type: 'SAST',
    ruleId: v.ruleId,
    file: v.relPath,
    line: v.lineNumber,
    severity: v.severity,
    message: v.message,
  }));
  const expiredViolations = buildExpiredSuppressionViolations([
    ...(resultSecrets.suppressions || []),
    ...(resultSast.suppressions || []),
  ]);
  return [...secretViolations, ...sastViolations, ...expiredViolations];
}

export function emitSecurityJson(
  resultSecrets: ReturnType<typeof verifySecrets>,
  resultSast: ReturnType<typeof verifySast>,
  isOk: boolean
): void {
  const exitCode = isOk ? 0 : (!resultSecrets.success ? 4 : 1);
  const payload: VerifyJsonPayload = {
    gate: 'security',
    success: isOk,
    exitCode,
    summary: {
      secretsScanned: resultSecrets.totalFilesScanned,
      secretFindings: resultSecrets.findingsCount,
      sastScanned: resultSast.totalFilesScanned,
      sastViolations: resultSast.violationsCount,
    },
    violations: buildSecurityViolations(resultSecrets, resultSast),
    ...(resultSast.warnings?.length ? { warnings: resultSast.warnings } : {}),
  };
  console.log(JSON.stringify(payload, null, 2));
}

export function writeSuppressionsAuditReport(rootDir: string, suppressions: SecuritySuppression[]): void {
  const targetPath = path.join(rootDir, 'reports', 'SUPPRESSIONS_AUDIT.md');
  writeReportFileIfChanged(targetPath, generateSuppressionsAuditReport(suppressions));
}

export function executeSecurityVerifiers(rootDir: string, options: SecurityVerifyCliOptions) {
  const entropyThreshold = parseOptionalFiniteNumber(options.entropy, '--entropy');
  const resultSecrets = verifySecrets({
    rootDir,
    diff: options.diff,
    baseBranch: options.base,
    gitleaks: options.gitleaks,
    entropyThreshold,
  });

  const resultSast = verifySast({
    rootDir,
    semgrep: options.semgrep,
    minSeverity: options.minSeverity as SastSeverity,
  });

  return { resultSecrets, resultSast };
}

export async function executeSecurityVerifiersAsync(rootDir: string, options: SecurityVerifyCliOptions) {
  const entropyThreshold = parseOptionalFiniteNumber(options.entropy, '--entropy');
  const resultSecrets = verifySecrets({
    rootDir,
    diff: options.diff,
    baseBranch: options.base,
    gitleaks: options.gitleaks,
    entropyThreshold,
  });
  const resultSast = await verifySastAsync(buildSastAsyncInput(rootDir, options));
  return { resultSecrets, resultSast };
}

export function printSecurityConsoleSummary(silent: boolean | undefined, hasExpired: boolean): void {
  if (silent) return;
  console.log(`  Audit exceptions report: ${pc.cyan('reports/SUPPRESSIONS_AUDIT.md')}`);
  if (hasExpired) {
    console.log(pc.red('  ✖ One or more security suppressions have expired! Quality Gate blocked.\n'));
  }
}

export function persistSecuritySarif(
  rootDir: string,
  resultSecrets: ReturnType<typeof verifySecrets>,
  resultSast: ReturnType<typeof verifySast>,
  customOutput?: string
): void {
  const doc = generateSecuritySarifReport({
    secretsResult: resultSecrets,
    sastResult: resultSast,
  });
  const targetPath = customOutput || path.join(rootDir, "reports", "security.sarif");
  writeSecuritySarifReport(targetPath, doc);
}

export function printSecurityConsole(
  resultSecrets: ReturnType<typeof verifySecrets>,
  resultSast: ReturnType<typeof verifySast>,
  silent: boolean | undefined,
  hasExpired: boolean
): void {
  if (!silent) {
    console.log(pc.bold(pc.cyan("\n🔐 [AI-SDLC] Verifying Deterministic Secrets and Credentials Detection (Gitleaks Gate)...")));
    printSecretsConsole(resultSecrets);
    console.log(pc.bold(pc.cyan("\n🛡️  [AI-SDLC] Verifying Shift-Left SAST Security (Injections & OWASP Top 10)...")));
    for (const warning of resultSast.warnings ?? []) {
      process.stderr.write(`[SAST WARNING] ${warning}\n`);
    }
    printSastConsole(resultSast);
  }
  printSecurityConsoleSummary(silent, hasExpired);
}

export function handleSecurityOutput(
  options: SecurityVerifyCliOptions,
  resultSecrets: ReturnType<typeof verifySecrets>,
  resultSast: ReturnType<typeof verifySast>,
  isOk: boolean,
  hasExpired: boolean
): boolean {
  if (isSarifOutput(options)) {
    if (!options.output) {
      const doc = generateSecuritySarifReport({
        secretsResult: resultSecrets,
        sastResult: resultSast,
      });
      console.log(serializeSarifDocument(doc));
    }
    return isOk;
  }
  if (isJsonOutput(options)) {
    emitSecurityJson(resultSecrets, resultSast, isOk);
    return isOk;
  }
  printSecurityConsole(resultSecrets, resultSast, options.silent, hasExpired);
  return isOk;
}

export function runVerifySecurity(options: SecurityVerifyCliOptions = {}): boolean {
  const rootDir = options.root || process.cwd();
  const { resultSecrets, resultSast } = executeSecurityVerifiers(rootDir, options);
  const allSuppressions = [...(resultSecrets.suppressions || []), ...(resultSast.suppressions || [])];
  writeSuppressionsAuditReport(rootDir, allSuppressions);
  if (!isSarifOutput(options) || Boolean(options.output)) {
    persistSecuritySarif(rootDir, resultSecrets, resultSast, options.output);
  }
  const hasExpired = allSuppressions.some((s) => s.status === 'expired');
  const isOk = resultSecrets.success && resultSast.success && !hasExpired;
  return handleSecurityOutput(options, resultSecrets, resultSast, isOk, hasExpired);
}

export async function runVerifySecurityAsync(options: SecurityVerifyCliOptions = {}): Promise<boolean> {
  const rootDir = options.root || process.cwd();
  const { resultSecrets, resultSast } = await executeSecurityVerifiersAsync(rootDir, options);
  const allSuppressions = [...(resultSecrets.suppressions || []), ...(resultSast.suppressions || [])];
  writeSuppressionsAuditReport(rootDir, allSuppressions);
  if (!isSarifOutput(options) || Boolean(options.output)) {
    persistSecuritySarif(rootDir, resultSecrets, resultSast, options.output);
  }
  const hasExpired = allSuppressions.some((s) => s.status === 'expired');
  const isOk = resultSecrets.success && resultSast.success && !hasExpired;
  return handleSecurityOutput(options, resultSecrets, resultSast, isOk, hasExpired);
}

export interface VerifyGherkinCliOptions extends VerifyBaseOptions {
  featuresOnly?: boolean;
}

export function mapLanguageMismatchViolation(m: NonNullable<ReturnType<typeof checkGherkinInSync>['stepLanguageMismatches']>[number]) {
  return {
    type: 'STEP_LANGUAGE_MISMATCH',
    code: 'STEP_LANGUAGE_MISMATCH',
    rule: 'STEP_LANGUAGE_MISMATCH',
    file: m.featureFile,
    expectedLanguages: m.expectedLanguages,
    foundLanguages: m.foundLanguages,
    missingLanguages: m.missingLanguages,
    message: `Step language mismatch for ${m.featureFile}: expected [${m.expectedLanguages.join(', ')}], found [${m.foundLanguages.join(', ')}], missing [${m.missingLanguages.join(', ')}].`,
  };
}

export function mapStepBindingViolation(d: NonNullable<ReturnType<typeof checkGherkinInSync>['stepBindingIssues']>[number]) {
  return {
    type: 'STEP_BINDING_DEFECT',
    code: d.code,
    rule: d.code,
    severity: d.severity,
    file: d.file,
    language: d.language,
    classification: d.classification,
    step: d.step,
    message: d.message,
  };
}

export function buildGherkinViolations(result: ReturnType<typeof checkGherkinInSync>) {
  const orphans = result.orphanFeatureFiles ?? [];
  const missingSteps = result.missingStepFiles ?? [];
  const mismatches = result.stepLanguageMismatches ?? [];
  const compilerErrors = result.compilerErrors ?? [];
  const stepIssues = result.stepBindingIssues ?? [];
  return [
    ...result.missingFiles.map((f) => ({ type: 'MISSING_FEATURE', file: f, message: `Missing .feature file: ${f}` })),
    ...result.outOfSyncFiles.map((f) => ({ type: 'OUT_OF_SYNC_FEATURE', file: f, message: `Out-of-sync .feature file: ${f}` })),
    ...orphans.map((f) => ({ type: 'ORPHAN_FEATURE', file: f, message: `Manual/orphan .feature file without Markdown source: ${f}` })),
    ...missingSteps.map((f) => ({
      type: 'MISSING_STEP_FILE',
      file: f,
      message: `Missing deterministic step definition file in tests/steps/ for: ${f}. Run 'aisdlc gherkin scaffold ${f} [--lang <lang>] --fallback'.`,
    })),
    ...mismatches.map(mapLanguageMismatchViolation),
    ...compilerErrors.map((msg) => ({ type: 'COMPILER_ERROR', code: 'COMPILER_ERROR', message: msg })),
    ...stepIssues.map(mapStepBindingViolation),
  ];
}

export function emitGherkinVerifyJson(result: ReturnType<typeof checkGherkinInSync>): void {
  const orphans = result.orphanFeatureFiles ?? [];
  const missingSteps = result.missingStepFiles ?? [];
  const mismatches = result.stepLanguageMismatches ?? [];
  const compilerErrors = result.compilerErrors ?? [];
  const stepIssues = result.stepBindingIssues ?? [];
  const payload: VerifyJsonPayload = {
    gate: 'gherkin',
    success: result.inSync,
    exitCode: result.inSync ? 0 : 1,
    summary: {
      totalFeatures: result.totalFeatures,
      missingCount: result.missingFiles.length,
      outOfSyncCount: result.outOfSyncFiles.length,
      orphanFeatureCount: orphans.length,
      missingStepFileCount: missingSteps.length,
      stepLanguageMismatchCount: mismatches.length,
      compilerErrorCount: compilerErrors.length,
      stepBindingIssueCount: stepIssues.length,
    },
    violations: buildGherkinViolations(result),
  };
  console.log(JSON.stringify(payload, null, 2));
}

export function printGherkinIssueList(items: string[], tag: string, suffix = ''): void {
  for (const f of items) {
    const extra = suffix ? suffix.replace('{file}', f) : '';
    console.log(`    ${pc.red('✖')} [${tag}] ${f}${extra}`);
  }
}

export function printLanguageMismatchList(
  mismatches: NonNullable<ReturnType<typeof checkGherkinInSync>['stepLanguageMismatches']>
): void {
  for (const m of mismatches) {
    console.log(
      `    ${pc.red('✖')} [STEP_LANGUAGE_MISMATCH] ${m.featureFile} (expected: ${m.expectedLanguages.join(',')}; found: ${m.foundLanguages.join(',')}; missing: ${m.missingLanguages.join(',')})`
    );
  }
}

export function printStepBindingIssues(
  stepIssues: NonNullable<ReturnType<typeof checkGherkinInSync>['stepBindingIssues']>
): void {
  for (const d of stepIssues) {
    console.log(`    ${pc.red('✖')} [${d.code}:${d.classification}] ${d.file}: ${d.message}`);
  }
}

export function countTotalGherkinIssues(result: ReturnType<typeof checkGherkinInSync>): number {
  return (
    result.missingFiles.length +
    result.outOfSyncFiles.length +
    (result.orphanFeatureFiles ?? []).length +
    (result.missingStepFiles ?? []).length +
    (result.stepLanguageMismatches ?? []).length +
    (result.compilerErrors ?? []).length +
    (result.stepBindingIssues ?? []).length
  );
}

export function printGherkinVerifyConsole(result: ReturnType<typeof checkGherkinInSync>): void {
  const totalOut = countTotalGherkinIssues(result);
  console.log(`  Evaluated features:      ${pc.bold(String(result.totalFeatures))}`);
  console.log(`  Violations / missing:    ${totalOut > 0 ? pc.red(String(totalOut)) : pc.green('0')}`);
  printGherkinIssueList(result.missingFiles, 'MISSING');
  printGherkinIssueList(result.outOfSyncFiles, 'OUT_OF_SYNC');
  printGherkinIssueList(result.orphanFeatureFiles ?? [], 'ORPHAN_FEATURE');
  printGherkinIssueList(result.missingStepFiles ?? [], 'MISSING_STEP_FILE', ' (run: aisdlc gherkin scaffold {file} [--lang <lang>] --fallback)');
  printLanguageMismatchList(result.stepLanguageMismatches ?? []);
  printGherkinIssueList(result.compilerErrors ?? [], 'COMPILER_ERROR');
  printStepBindingIssues(result.stepBindingIssues ?? []);
  console.log(result.inSync ? pc.green('\n✔ BDD Synchronization COMPLIANT\n') : pc.red('\n✖ BDD Synchronization BLOCKED\n'));
}

export function runVerifyGherkin(options: VerifyGherkinCliOptions = {}): boolean {
  const rootDir = options.root || process.cwd();
  const useJson = isJsonOutput(options);
  const isSilent = Boolean(options.silent || useJson);

  if (!isSilent) {
    console.log(pc.bold(pc.cyan('\n🥒 [AI-SDLC] Verifying BDD Synchronization (Gherkin -> .feature)...')));
  }

  const result = checkGherkinInSync({ rootDir, featuresOnly: options.featuresOnly });

  if (useJson) {
    emitGherkinVerifyJson(result);
    return result.inSync;
  }
  if (!options.silent) {
    printGherkinVerifyConsole(result);
  }
  return result.inSync;
}

export interface PrivacyVerifyCliOptions extends VerifyBaseOptions {
  policy?: string;
  ropaReport?: boolean | string;
  report?: boolean | string;
  minSeverity?: string;
}

export function emitPrivacyJson(result: ReturnType<typeof verifyPrivacy>): void {
  const payload: VerifyJsonPayload = {
    gate: 'privacy',
    success: result.success,
    exitCode: result.success ? 0 : 5,
    summary: {
      totalFilesScanned: result.totalFilesScanned,
      dataAssetsCount: result.dataAssetsCount,
      ropaCount: result.ropaRecordsCount,
      ropaRecordsCount: result.ropaRecordsCount,
      privacyRequirementsCount: result.privacyRequirementsCount,
      violationsCount: result.violationsCount,
    },
    violations: result.violations,
    artifacts: {
      ropaInventoryPath: result.ropaOutputPath,
      reportPath: result.reportOutputPath,
    },
  };
  console.log(JSON.stringify(payload, null, 2));
}

export function printPrivacyConsole(result: ReturnType<typeof verifyPrivacy>): void {
  console.log(`  Scanned source files:    ${pc.bold(String(result.totalFilesScanned))}`);
  console.log(`  Data assets (DATA-ASSET):${pc.bold(String(result.dataAssetsCount))}`);
  console.log(`  ROPA records (Art. 30):  ${pc.bold(String(result.ropaRecordsCount))}`);
  console.log(`  Privacy reqs (PRIV-REQ): ${pc.bold(String(result.privacyRequirementsCount))}`);
  console.log(`  Privacy violations:      ${result.violationsCount > 0 ? pc.red(String(result.violationsCount)) : pc.green('0')}`);
  if (result.ropaOutputPath) console.log(`  ROPA Inventory generated:${pc.cyan(result.ropaOutputPath)}`);
  if (result.reportOutputPath) console.log(`  Privacy Report generated:${pc.cyan(result.reportOutputPath)}`);
  if (result.violations.length > 0) {
    console.log(pc.red('\n  Detected privacy violations:'));
    for (const v of result.violations) {
      const loc = v.lineNumber ? `${v.relPath}:${v.lineNumber}` : v.relPath;
      console.log(`    ${pc.red('✖')} [${v.severity}] [${v.ruleId}] ${pc.bold(loc)}: ${v.message}`);
    }
  }
  console.log(result.success ? pc.green('\n✔ Data Protection & Privacy COMPLIANT\n') : pc.red('\n✖ Data Protection & Privacy BLOCKED (Exit Code 5)\n'));
}

export function buildPrivacyVerifyInput(options: PrivacyVerifyCliOptions, rootDir: string) {
  const ropa = resolveOptionalArtifactFlag(options.ropaReport);
  const report = resolveOptionalArtifactFlag(options.report);
  return {
    rootDir,
    policyPath: options.policy,
    generateRopa: options.ropaReport !== undefined ? Boolean(ropa.enabled) : undefined,
    ropaOutputPath: ropa.filePath,
    reportOutputPath: report.filePath ?? (report.enabled ? 'reports/PRIVACY_SCAN_REPORT.md' : undefined),
  };
}

export function runVerifyPrivacy(options: PrivacyVerifyCliOptions = {}): boolean {
  const rootDir = options.root || process.cwd();
  const useJson = isJsonOutput(options);
  const isSilent = Boolean(options.silent || useJson);

  if (!isSilent) {
    console.log(pc.bold(pc.cyan('\n🔒 [AI-SDLC] Verifying Data Protection & Privacy-by-Design (GDPR / LOPDGDD / PII-SAST)...')));
  }

  const result = verifyPrivacy(buildPrivacyVerifyInput(options, rootDir));

  if (useJson) {
    emitPrivacyJson(result);
    return result.success;
  }
  if (!options.silent) {
    printPrivacyConsole(result);
  }
  return result.success;
}

export function collectSyncNonAsyncGates(options: QualityVerifyOptions, root: string, isSilent: boolean) {
  return {
    quality: { success: runVerifyQuality({ ...options, root, silent: isSilent, json: false }) },
    traceability: { success: runVerifyTraceability({ root, silent: isSilent, json: false }) },
    governance: { success: runVerifyGovernance({ root, silent: isSilent, json: false }) },
    testing: { success: runVerifyTesting({ root, silent: isSilent, json: false }) },
    gherkin: { success: runVerifyGherkin({ root, silent: isSilent, json: false }) },
    pdac: { success: runVerifyPdac({ root, silent: isSilent, json: false }) },
    schemas: { success: runVerifySchemas({ root, silent: isSilent, json: false }) },
    duplicates: { success: runVerifyDuplicates({ root, silent: isSilent, json: false }) },
    friction: { success: runVerifyFriction({ root, silent: isSilent, json: false }) },
    privacy: { success: runVerifyPrivacy({ root, silent: isSilent, json: false }) },
    architecture: { success: runVerifyArchitecture({ root, silent: isSilent, json: false }) },
    testQuality: { success: runVerifyTestQuality({ root, silent: isSilent, json: false }) },
  };
}

export function emitMutationGateJson(result: MutationGateResult): void {
  const { score, killed, survived, timeout, noCoverage, compileError, ignored, totalMutants, packages } = result;
  const payload: VerifyJsonPayload = {
    gate: 'mutation',
    code: result.gate,
    success: result.success,
    exitCode: result.success ? 0 : 1,
    state: result.state,
    ...(result.engine ? { engine: result.engine } : {}),
    ...(result.engines ? { engines: result.engines } : {}),
    score,
    baselineScore: result.baselineScore,
    minMutationScore: result.minMutationScore,
    ratchetActive: result.ratchetActive,
    baselineUpdated: result.baselineUpdated,
    summary: { score, killed, survived, timeout, noCoverage, compileError, ignored, totalMutants, packages },
    diagnostics: result.diagnostics,
    violations: result.diagnostics,
  };
  console.log(JSON.stringify(payload, null, 2));
}

export function printMutationGateText(result: MutationGateResult): void {
  console.log(pc.bold(pc.cyan('\n🧬 [AI-SDLC] Verifying Mutation Testing Gate (AISDLC007)...')));
  console.log(`  Score: ${result.score.toFixed(2)}% (killed=${result.killed}, timeout=${result.timeout}, survived=${result.survived}, noCoverage=${result.noCoverage})`);
  for (const eng of result.engines ?? []) {
    const verdict = eng.success ? pc.green('PASS') : pc.red('BLOCKED');
    const baseStr = eng.baselineScore !== undefined ? `${eng.baselineScore.toFixed(2)}%` : 'none';
    const relReport = path.relative(process.cwd(), eng.reportPath) || eng.reportPath;
    console.log(`  [${verdict}] ${eng.engine}: ${eng.score.toFixed(2)}% (baseline: ${baseStr}, report: ${relReport})`);
  }
  for (const diag of result.diagnostics) {
    console.log(pc.red(`  ✖ [${diag.code}] ${diag.message}`));
  }
  console.log(result.success ? pc.green('✔ Mutation Testing Gate (AISDLC007) PASSED') : pc.red('✖ Mutation Testing Gate (AISDLC007) BLOCKED'));
}

export function runVerifyMutation(options: MutationVerifyOptions = {}): boolean {
  const result = verifyMutationGate({
    rootDir: options.root || process.cwd(),
    policyPath: options.policy,
    baselinePath: options.baseline,
    reportPath: options.report,
    engine: options.engine,
    configPath: options.config,
    mutate: options.mutate,
    incremental: options.incremental,
    updateBaseline: options.updateBaseline,
    ratchet: options.ratchet,
    run: options.run,
  });
  if (isJsonOutput(options)) {
    emitMutationGateJson(result);
    return result.success;
  }
  if (!options.silent) {
    printMutationGateText(result);
  }
  return result.success;
}

export function resolveMutationReportCandidate(root: string, policyPath?: string): string {
  const policyFile = confineWorkspacePath(policyPath || 'quality-policy.yaml', root, {
    mustExist: Boolean(policyPath),
  });
  let relReport = 'reports/mutation/mutation.json';
  if (fs.existsSync(policyFile)) {
    const policy = parseQualityPolicy(fs.readFileSync(policyFile, 'utf-8'));
    if (policy.mutation_testing?.report_path) relReport = policy.mutation_testing.report_path;
  }
  return confineWorkspacePath(relReport, root);
}

export function collectExistingNativeReportTargets(
  realRoot: string,
  strykerCandidate: string,
  policyPath?: string
): Array<{ engine: MutationEngineId; reportPath: string }> {
  const policyFile = confineWorkspacePath(policyPath || 'quality-policy.yaml', realRoot);
  const policy = fs.existsSync(policyFile) ? parseQualityPolicy(fs.readFileSync(policyFile, 'utf-8')) : undefined;
  const existing: Array<{ engine: MutationEngineId; reportPath: string }> = [];
  const seen = new Set<MutationEngineId>();
  for (const t of detectMutationEngineTargets(realRoot)) {
    const candidate = resolveMutationEngineReportPath(t.engine, realRoot, t.stackRoot, policy);
    if (fs.existsSync(candidate)) {
      existing.push({ engine: t.engine, reportPath: candidate });
      seen.add(t.engine);
    }
  }
  if (!seen.has('stryker-js') && fs.existsSync(strykerCandidate)) {
    existing.push({ engine: 'stryker-js', reportPath: strykerCandidate });
  }
  return existing;
}

export function evaluateWithMutationForced(
  options: QualityVerifyOptions,
  root: string,
  isSilent = false
): { success: boolean; state: 'GATE-PASSED' | 'GATE-BLOCKED' | 'SKIPPED' } {
  const res = verifyMutationGate({
    rootDir: root,
    policyPath: options.policy,
    baselinePath: typeof options.baseline === 'string' ? options.baseline : undefined,
    ratchet: options.ratchet,
    run: true,
  });
  if (!isSilent && !options.silent && !isJsonOutput(options)) {
    printMutationGateText(res);
  }
  return { success: res.success, state: res.state };
}

export function resolveMutationReportOrLog(root: string, policy: string | undefined, silent: boolean): string | null {
  try {
    return resolveMutationReportCandidate(root, policy);
  } catch (err) {
    if (!silent) console.log(pc.red(`  ✖ [AISDLC007] ${err instanceof Error ? err.message : String(err)}`));
    return null;
  }
}

export function evaluateConditionalMutationGate(
  options: QualityVerifyOptions,
  root: string,
  isSilent = false
): { success: boolean; state: 'GATE-PASSED' | 'GATE-BLOCKED' | 'SKIPPED' } {
  const silent = isSilent || Boolean(options.silent) || isJsonOutput(options);
  const reportCandidate = resolveMutationReportOrLog(root, options.policy, silent);
  if (!reportCandidate) return { success: false, state: 'GATE-BLOCKED' };
  if (options.withMutation) return evaluateWithMutationForced(options, root, silent);
  const existing = collectExistingNativeReportTargets(fs.realpathSync(root), reportCandidate, options.policy);
  if (existing.length === 0) return { success: true, state: 'SKIPPED' };
  const baselinePath = typeof options.baseline === 'string' ? options.baseline : undefined;
  const results = existing.map((item) =>
    verifyMutationGate({ rootDir: root, policyPath: options.policy, baselinePath, engine: item.engine, reportPath: item.reportPath, ratchet: options.ratchet, run: false })
  );
  if (!silent) results.forEach(printMutationGateText);
  const success = results.every((r) => r.success);
  return { success, state: success ? 'GATE-PASSED' : 'GATE-BLOCKED' };
}

export function collectAllGates(options: QualityVerifyOptions, root: string, isSilent: boolean) {
  return {
    ...collectSyncNonAsyncGates(options, root, isSilent),
    licenses: { success: runVerifyLicenses({ root, silent: isSilent, json: false }) },
    security: { success: runVerifySecurity({ root, silent: isSilent, json: false }) },
    mutation: evaluateConditionalMutationGate(options, root, isSilent),
  };
}

export function emitPolyglotLintersJson(result: PolyglotLinterResult): void {
  const payload: VerifyJsonPayload = {
    gate: 'polyglotLinters',
    success: result.success,
    exitCode: result.success ? 0 : 1,
    summary: {
      detectedStacks: result.detectedStacks,
      diagnosticsCount: result.diagnostics.length,
      warningsCount: result.warnings.length,
      errorsCount: result.errors.length,
    },
    diagnostics: result.diagnostics,
    warnings: result.warnings,
    violations: result.errors.map((message) => ({ gate: 'polyglotLinters', message })),
  };
  console.log(JSON.stringify(payload, null, 2));
}

export function printPolyglotLintersText(result: PolyglotLinterResult): void {
  console.log(pc.bold(pc.cyan(`\n🔧 [AI-SDLC] Verifying Polyglot Linters & Compilers (${result.detectedStacks.join(', ') || 'none'})...`)));
  for (const w of result.warnings) {
    console.log(pc.yellow(`  ⚠ ${w}`));
  }
  for (const err of result.errors) {
    console.log(pc.red(`  ✖ ${err}`));
  }
  console.log(result.success ? pc.green('✔ Polyglot Linters COMPLIANT') : pc.red('✖ Polyglot Linters FAILED'));
}

export function reportPolyglotLintersOutcome(
  result: PolyglotLinterResult,
  useJson: boolean,
  isSilent: boolean
): boolean {
  if (useJson) {
    emitPolyglotLintersJson(result);
    return result.success;
  }
  if (!isSilent) {
    printPolyglotLintersText(result);
  }
  return result.success;
}

export function buildPolyglotRunnerOptions(
  options: QualityVerifyOptions,
  rootDir: string,
  isSilent: boolean
) {
  const nonInteractive = Boolean(options.nonInteractive || isSilent);
  const noInstallPrompt = Boolean(options.noInstallPrompt || isSilent);
  return {
    rootDir,
    nonInteractive,
    noInstallPrompt,
    confirmInstall: nonInteractive || noInstallPrompt ? undefined : createTtyConfirmInstall(),
  };
}

export async function runVerifyPolyglotLintersAsync(options: QualityVerifyOptions = {}): Promise<boolean> {
  const rootDir = options.root || process.cwd();
  const useJson = isJsonOutput(options);
  const isSilent = Boolean(options.silent || useJson);
  const skipInTest = Boolean(process.env.VITEST) && !options.forceExternalLinters;
  if (options.skipExternalLinters || skipInTest) {
    if (useJson) emitPolyglotLintersJson({ success: true, detectedStacks: [], diagnostics: [], warnings: [], errors: [] });
    return true;
  }
  const result = await runPolyglotLinters(buildPolyglotRunnerOptions(options, rootDir, isSilent));
  return reportPolyglotLintersOutcome(result, useJson, isSilent);
}

export async function collectAllGatesAsync(options: QualityVerifyOptions, root: string, isSilent: boolean) {
  return {
    ...collectSyncNonAsyncGates(options, root, isSilent),
    licenses: { success: await runVerifyLicensesAsync({ root, silent: isSilent, json: false }) },
    security: { success: await runVerifySecurityAsync({ root, silent: isSilent, json: false }) },
    polyglotLinters: {
      success: await runVerifyPolyglotLintersAsync({ ...options, root, silent: isSilent, json: false }),
    },
    mutation: evaluateConditionalMutationGate(options, root, isSilent),
  };
}

export function resolveVerifyAllExitCode(allPassed: boolean, gatesSummary: Record<string, { success: boolean }>): number {
  if (allPassed) return 0;
  if (gatesSummary.security?.success === false) return 4;
  if (gatesSummary.privacy?.success === false) return 5;
  return 1;
}

export function emitVerifyAllJson(gatesSummary: Record<string, { success: boolean }>, allPassed: boolean): void {
  const totalGates = Object.keys(gatesSummary).length;
  const passedCount = Object.values(gatesSummary).filter((g) => g.success).length;
  const failedCount = totalGates - passedCount;
  const exitCode = resolveVerifyAllExitCode(allPassed, gatesSummary);

  const violations = Object.entries(gatesSummary)
    .filter(([, g]) => !g.success)
    .map(([name]) => ({ gate: name, message: `Gate ${name} failed verification criteria` }));

  const payload: VerifyJsonPayload = {
    gate: 'all',
    success: allPassed,
    exitCode,
    summary: { totalGates, passedGates: passedCount, failedGates: failedCount },
    gates: gatesSummary,
    violations,
  };
  console.log(JSON.stringify(payload, null, 2));
}

const VERIFY_ALL_GATES_LIST: Array<{ key: string; title: string }> = [
  { key: 'quality', title: '  1.  Quality Gate (Complexity/Maintainability): ' },
  { key: 'traceability', title: '  2.  360° Traceability (RTM):                   ' },
  { key: 'governance', title: '  3.  Governance and Autonomy Modes:             ' },
  { key: 'testing', title: '  4.  Test Coverage (Reqs & Tasks):              ' },
  { key: 'gherkin', title: '  5.  BDD Synchronization (Gherkin -> .feature): ' },
  { key: 'licenses', title: '  6.  Open Source Licenses:                      ' },
  { key: 'pdac', title: '  7.  PDaC & Cryptographic Drift:                ' },
  { key: 'schemas', title: '  8.  Artifact JSON Schemas (+ Handoff YAML):    ' },
  { key: 'duplicates', title: '  9.  Duplicate Requirements (Shift-Left Gate):  ' },
  { key: 'friction', title: '  10. Progressive Friction & Anti-Bypass:        ' },
  { key: 'security', title: '  11. Shift-Left Security (Secrets & SAST):      ' },
  { key: 'privacy', title: '  12. Data Protection & Privacy (GDPR/PII-SAST): ' },
  { key: 'polyglotLinters', title: '  13. Polyglot Linters & Compilers:            ' },
  { key: 'mutation', title: '  14. Mutation Testing Gate (AISDLC007):         ' },
  { key: 'architecture', title: '  15. Architecture Verification & Boundaries:    ' },
  { key: 'testQuality', title: '  16. Anti-Vacuous Test Quality (AST):         ' },
];

export function formatGateStatusLabel(entry?: { success: boolean; state?: string }): string {
  if (entry?.state === 'SKIPPED') return pc.yellow('SKIPPED');
  return entry?.success ? pc.green('PASSED') : pc.red('FAILED');
}

export function printVerifyAllSummaryTable(
  gatesSummary: Record<string, { success: boolean; state?: string }>,
  allPassed: boolean
): void {
  console.log(pc.bold(pc.magenta('================================================================')));
  console.log(pc.bold('CI/CD EVALUATION SUMMARY:'));
  for (const item of VERIFY_ALL_GATES_LIST) {
    if (!Object.prototype.hasOwnProperty.call(gatesSummary, item.key)) continue;
    console.log(`${item.title}${formatGateStatusLabel(gatesSummary[item.key])}`);
  }
  console.log(pc.bold(pc.magenta('================================================================')));

  const exitCode = resolveVerifyAllExitCode(allPassed, gatesSummary);
  if (allPassed) {
    console.log(pc.bold(pc.green(`\n✨ FINAL VERDICT: REPOSITORY COMPLIANT WITH AI-SDLC STANDARD (EXIT ${exitCode})\n`)));
  } else {
    console.log(pc.bold(pc.red(`\n⛔ FINAL VERDICT: BLOCKED BY DETECTED VIOLATIONS (EXIT ${exitCode})\n`)));
  }
}

export function finalizeVerifyAll(
  gatesSummary: Record<string, { success: boolean }>,
  options: QualityVerifyOptions,
  useJson: boolean
): boolean {
  const allPassed = Object.values(gatesSummary).every((g) => g.success);
  if (useJson) {
    emitVerifyAllJson(gatesSummary, allPassed);
    return allPassed;
  }
  if (!options.silent) {
    printVerifyAllSummaryTable(gatesSummary, allPassed);
  }
  return allPassed;
}

export function runVerifyAll(options: QualityVerifyOptions = {}): boolean {
  const useJson = isJsonOutput(options);
  const isSilent = Boolean(options.silent || useJson);
  if (!isSilent) {
    console.log(pc.bold(pc.magenta('================================================================')));
    console.log(pc.bold(pc.magenta('          AI-SDLC: FULL QUALITY GATES AND GOVERNANCE SUITE      ')));
    console.log(pc.bold(pc.magenta('================================================================')));
  }
  const root = options.root || process.cwd();
  const gatesSummary = collectAllGates(options, root, isSilent);
  return finalizeVerifyAll(gatesSummary, options, useJson);
}

export async function runVerifyAllAsync(options: QualityVerifyOptions = {}): Promise<boolean> {
  const useJson = isJsonOutput(options);
  const isSilent = Boolean(options.silent || useJson);
  if (!isSilent) {
    console.log(pc.bold(pc.magenta('================================================================')));
    console.log(pc.bold(pc.magenta('          AI-SDLC: FULL QUALITY GATES AND GOVERNANCE SUITE      ')));
    console.log(pc.bold(pc.magenta('================================================================')));
  }
  const root = options.root || process.cwd();
  const gatesSummary = await collectAllGatesAsync(options, root, isSilent);
  return finalizeVerifyAll(gatesSummary, options, useJson);
}

export function printSkillsIntegrityOutput(
  integrity: ReturnType<typeof verifySkillsIntegrity>,
  evidence: ReturnType<typeof verifySkillExecutionEvidence> | undefined,
  success: boolean
): void {
  console.log(pc.bold(pc.cyan(`\n🔍 [AI-SDLC] Verifying Skills Integrity (${integrity.checkedSkills} skills)...`)));
  for (const v of integrity.violations) {
    console.log(pc.red(`  ✖ [${v.code}] ${v.skillFile}: ${v.message}`));
  }
  if (evidence) {
    console.log(
      pc.cyan(`  ℹ Execution evidence for '${evidence.skillId}': ${evidence.status} (executed: ${evidence.executedTools.join(', ') || 'none'})`)
    );
  }
  console.log(success ? pc.green('✔ Skills Integrity COMPLIANT') : pc.red('✖ Skills Integrity FAILED'));
}

export function runVerifySkills(options: VerifyBaseOptions & { skill?: string } = {}): boolean {
  const root = options.root || process.cwd();
  const useJson = isJsonOutput(options);
  const integrity = verifySkillsIntegrity(root);
  const evidence = options.skill ? verifySkillExecutionEvidence(root, options.skill) : undefined;
  const success = integrity.success;

  if (useJson) {
    console.log(JSON.stringify({ gate: 'skills', success, exitCode: success ? 0 : 1, integrity, ...(evidence ? { evidence } : {}) }, null, 2));
    return success;
  }

  if (!options.silent) {
    printSkillsIntegrityOutput(integrity, evidence, success);
  }
  return success;
}

export type ArchitectureVerifyOptions = VerifyBaseOptions;

export function buildArchitectureViolations(result: ArchitectureVerificationResult) {
  return result.violations.map((v) => ({
    code: v.code,
    artifactId: v.artifactId,
    artifactType: v.artifactType,
    file: v.file,
    ruleKind: v.ruleKind,
    ...(v.checkId ? { checkId: v.checkId } : {}),
    ...(v.sourceFile ? { sourceFile: v.sourceFile } : {}),
    ...(v.targetImport ? { targetImport: v.targetImport } : {}),
    message: v.message,
  }));
}

export function emitArchitectureJson(result: ArchitectureVerificationResult): void {
  const payload: VerifyJsonPayload = {
    gate: 'architecture',
    success: result.success,
    exitCode: result.success ? 0 : 1,
    summary: {
      evaluatedArtifacts: result.evaluatedArtifacts,
      compliantArtifacts: result.compliantArtifacts,
      failedArtifacts: result.failedArtifacts,
      violationsCount: result.violations.length,
    },
    violations: buildArchitectureViolations(result),
  };
  console.log(JSON.stringify(payload, null, 2));
}

export function printArchitectureConsole(result: ArchitectureVerificationResult): void {
  console.log(`  Evaluated architecture artifacts: ${pc.bold(String(result.evaluatedArtifacts))}`);
  console.log(`  Compliant artifacts:              ${pc.green(String(result.compliantArtifacts))}`);
  console.log(`  Violations detected:              ${result.violations.length > 0 ? pc.red(String(result.violations.length)) : pc.green('0')}`);
  for (const v of result.violations) {
    console.log(`    ${pc.red('✖')} [${v.code}] ${v.file} (${v.artifactId}): ${v.message}`);
  }
  console.log(
    result.success
      ? pc.green('\n✔ Architecture Verification & Boundaries COMPLIANT (Gate 15)\n')
      : pc.red('\n✖ Architecture Verification & Boundaries BLOCKED (Gate 15)\n')
  );
}

export type TestQualityVerifyOptions = VerifyBaseOptions;

export function buildTestQualityViolations(result: TestQualityVerificationResult) {
  return result.violations.map((v) => ({
    code: v.code,
    file: v.file,
    line: v.line,
    testName: v.testName,
    language: v.language,
    message: v.message,
  }));
}

export function emitTestQualityJson(result: TestQualityVerificationResult): void {
  const payload: VerifyJsonPayload = {
    gate: 'test-quality',
    success: result.success,
    exitCode: result.success ? 0 : 1,
    summary: {
      filesScanned: result.filesScanned,
      testsAnalyzed: result.testsAnalyzed,
      violationsCount: result.violationsCount,
    },
    violations: buildTestQualityViolations(result),
  };
  console.log(JSON.stringify(payload, null, 2));
}

export function printTestQualityConsole(result: TestQualityVerificationResult): void {
  console.log(`  Test files scanned: ${pc.bold(String(result.filesScanned))}`);
  console.log(`  Tests analyzed:     ${pc.bold(String(result.testsAnalyzed))}`);
  console.log(`  Violations:         ${result.violationsCount > 0 ? pc.red(String(result.violationsCount)) : pc.green('0')}`);
  for (const v of result.violations) {
    console.log(`    ${pc.red('✖')} [${v.code}] ${v.file}:${v.line} (${v.testName}): ${v.message}`);
  }
  console.log(
    result.success
      ? pc.green('\n✔ Anti-Vacuous Test Quality COMPLIANT (Gate 16)\n')
      : pc.red('\n✖ Anti-Vacuous Test Quality BLOCKED (Gate 16)\n')
  );
}

export function runVerifyTestQuality(options: TestQualityVerifyOptions = {}): boolean {
  const rootDir = options.root || process.cwd();
  const useJson = isJsonOutput(options);
  const isSilent = Boolean(options.silent || useJson);
  if (!isSilent) {
    console.log(pc.bold(pc.cyan('\n🔍 [AI-SDLC] Verifying Anti-Vacuous Test Quality (Gate 16)...')));
  }
  const result = verifyTestQuality({ rootDir });
  if (useJson) {
    emitTestQualityJson(result);
    return result.success;
  }
  if (!options.silent) {
    printTestQualityConsole(result);
  }
  return result.success;
}

export function runVerifyArchitecture(options: ArchitectureVerifyOptions = {}): boolean {
  const rootDir = options.root || process.cwd();
  const useJson = isJsonOutput(options);
  const isSilent = Boolean(options.silent || useJson);
  if (!isSilent) {
    console.log(pc.bold(pc.cyan('\n🔍 [AI-SDLC] Verifying Architecture Coverage & Boundaries (Gate 15)...')));
  }
  const result = verifyArchitectureCoverage({ rootDir });
  if (useJson) {
    emitArchitectureJson(result);
    return result.success;
  }
  if (!options.silent) {
    printArchitectureConsole(result);
  }
  return result.success;
}



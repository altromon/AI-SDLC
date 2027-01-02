/**
 * CLI Handler: aisdlc check
 * Unified Pre-flight check command with optional non-destructive auto-fix.
 */

import pc from 'picocolors';
import {
  autoScaffoldMissingSteps,
  checkGherkinInSync,
  collectManifestDirs,
  detectAuxiliaryLanguageInDir,
  detectDefaultScaffoldLanguage,
  detectLanguageInDir,
  detectPrimaryLanguageInDir,
  disambiguateCMake,
  disambiguateGradleKts,
  enqueueChildDirs,
  extractGherkinFeatures,
  hasAnyFile,
  hasDotnetProjectFiles,
  hasSubtreeExtension,
  matchesSubtreeEntry,
  normalizeScaffoldLanguage,
  PreflightCheckOptions,
  PreflightCheckResult,
  PreflightGateSummary,
  readConfiguredScaffoldLanguage,
  readJsonConfigLanguage,
  readYamlPolicyLanguage,
  scaffoldLanguageMismatches,
  scaffoldMissingStepFiles,
  verifyArchitectureCoverage,
  verifyTestQuality,
  verifyArtifactDuplicates,
  verifyArtifactsSchemas,
  verifyLicenses,
  verifyPdacGraph,
  verifyPrivacy,
  verifyProgressiveFriction,
  verifyQualityGate,
  verifySast,
  verifySecrets,
  verifyTasksGovernance,
  verifyTestingCoverage,
  verifyTraceability,
} from '@aisdlc/core';
import { isJsonOutput } from './verify.js';

export {
  autoScaffoldMissingSteps,
  collectManifestDirs,
  detectAuxiliaryLanguageInDir,
  detectDefaultScaffoldLanguage,
  detectLanguageInDir,
  detectPrimaryLanguageInDir,
  disambiguateCMake,
  disambiguateGradleKts,
  enqueueChildDirs,
  hasAnyFile,
  hasDotnetProjectFiles,
  hasSubtreeExtension,
  matchesSubtreeEntry,
  normalizeScaffoldLanguage,
  readConfiguredScaffoldLanguage,
  readJsonConfigLanguage,
  readYamlPolicyLanguage,
  scaffoldLanguageMismatches,
  scaffoldMissingStepFiles,
};

export interface CheckCommandOptions extends PreflightCheckOptions {
  json?: boolean;
  format?: string;
  vuln?: boolean;
}

export function runAutoFix(rootDir: string, silent?: boolean): { gherkinCount: number; digestsCount: number } {
  const gherkinRes = extractGherkinFeatures({ rootDir });
  const scaffoldedCount = autoScaffoldMissingSteps(rootDir);

  if (!silent) {
    if (gherkinRes.features.length > 0) {
      console.log(`  ${pc.cyan('🔧 [AUTO-FIX]')} Synchronized ${pc.bold(String(gherkinRes.features.length))} .feature files (${gherkinRes.totalScenarios} scenarios).`);
    }
    if (scaffoldedCount > 0) {
      console.log(`  ${pc.cyan('🔧 [AUTO-FIX]')} Scaffolded ${pc.bold(String(scaffoldedCount))} deterministic step files in tests/steps/.`);
    }
  }

  return { gherkinCount: gherkinRes.features.length, digestsCount: 0 };
}

export function buildGherkinFailedGate(
  totalOut: number,
  hasMissingSteps: boolean,
  hasLanguageMismatch = false,
  hasStepBindingIssues = false
): PreflightGateSummary {
  const remediation = hasLanguageMismatch
    ? "STEP_LANGUAGE_MISMATCH: Run 'aisdlc gherkin scaffold <feature-file> [--lang <expected>] --fallback' or 'aisdlc check --fix' to generate matching step definitions."
    : hasMissingSteps
      ? "Run 'aisdlc gherkin scaffold <feature-file> [--lang <lang>] --fallback' to generate step definitions in tests/steps/."
      : hasStepBindingIssues
        ? "AISDLC005: Implement or fix pending/undefined/unsafe step definitions in tests/steps/ and re-run 'aisdlc verify gherkin'."
        : "Run 'aisdlc check --fix' to extract and regenerate .feature files, and remove orphan manual .feature files.";
  return {
    name: 'BDD Synchronization (Gherkin -> .feature & steps)',
    status: 'FAILED',
    message: `${Math.max(totalOut, 1)} Gherkin sync/step-scaffold violation(s) detected`,
    remediation,
  };
}

export function countGherkinSyncIssues(syncCheck: ReturnType<typeof checkGherkinInSync>): number {
  return (
    syncCheck.missingFiles.length +
    syncCheck.outOfSyncFiles.length +
    (syncCheck.orphanFeatureFiles?.length ?? 0) +
    (syncCheck.missingStepFiles?.length ?? 0) +
    (syncCheck.stepLanguageMismatches?.length ?? 0) +
    (syncCheck.compilerErrors?.length ?? 0) +
    (syncCheck.stepBindingIssues?.length ?? 0)
  );
}

export function auditGherkinGate(rootDir: string, wasAutoFixed: boolean): PreflightGateSummary {
  const syncCheck = checkGherkinInSync({ rootDir });
  const totalOut = countGherkinSyncIssues(syncCheck);
  if (!syncCheck.inSync || totalOut > 0) {
    return buildGherkinFailedGate(
      totalOut,
      (syncCheck.missingStepFiles?.length ?? 0) > 0,
      (syncCheck.stepLanguageMismatches?.length ?? 0) > 0,
      (syncCheck.stepBindingIssues?.length ?? 0) > 0
    );
  }
  return {
    name: 'BDD Synchronization (Gherkin -> .feature & steps)',
    status: wasAutoFixed ? 'FIXED' : 'PASSED',
    message: wasAutoFixed
      ? `${syncCheck.totalFeatures} specifications automatically synchronized`
      : `${syncCheck.totalFeatures} specifications and step scaffolds up to date on disk`,
  };
}

export function auditPdacGate(rootDir: string, wasAutoFixed: boolean): PreflightGateSummary {
  const res = verifyPdacGraph({ rootDir });
  if (res.success) {
    return {
      name: 'PDaC Integrity & SHA-256 Drift',
      status: wasAutoFixed ? 'FIXED' : 'PASSED',
      message: `${res.totalNodes} nodes and ${res.totalEdges} citations cryptographically aligned`,
    };
  }
  return {
    name: 'PDaC Integrity & SHA-256 Drift',
    status: 'FAILED',
    message: `${res.drifts.length} digest drift(s) detected (STALE)`,
    remediation: "Run 'aisdlc check --fix' to automatically synchronize citation digests.",
  };
}

export function formatNonMetricQualityFailure(
  res: ReturnType<typeof verifyQualityGate>
): { message: string; remediation: string } {
  const untested = res.untestedFunctions ?? [];
  if (untested.length > 0) {
    return { message: `${untested.length} function(s) missing unit tests (e.g. ${untested[0].functionName})`, remediation: 'Add unit tests covering all exported and internal functions in test files.' };
  }
  const ui = res.untestedUiComponents ?? [];
  if (ui.length > 0) {
    return { message: `${ui.length} UI component(s) missing driver tests (e.g. ${ui[0].componentName})`, remediation: 'Add UI/E2E or console driver tests referencing each UI component.' };
  }
  const cov = res.coverageViolations ?? [];
  return {
    message: cov.length > 0 ? `${cov.length} coverage threshold violation(s): ${cov[0]}` : `${res.failCount} function(s) exceed quality thresholds`,
    remediation: cov.length > 0 ? 'Increase test coverage to meet quality-policy.yaml thresholds.' : 'Run aisdlc verify quality for details.',
  };
}

export function formatQualityGateFailure(
  res: ReturnType<typeof verifyQualityGate>
): { message: string; remediation: string } {
  const metricFail = res.results.find(
    (r) => r.status === 'FAIL' && r.violations.some((v) => !v.startsWith('Missing unit test'))
  );
  if (metricFail) {
    return {
      message: `${res.failCount} function(s) exceed quality thresholds (e.g. ${metricFail.functionName}: ${metricFail.violations.join(', ')})`,
      remediation: 'Refactor offending functions by reducing conditional branches and lines of code.',
    };
  }
  return formatNonMetricQualityFailure(res);
}

export function auditQualityGate(rootDir: string): PreflightGateSummary {
  const res = verifyQualityGate({ rootDir, requireCoverageReport: false });
  if (res.success) {
    return {
      name: 'Quality Gate (Complexity & Maintainability)',
      status: 'PASSED',
      message: `${res.passCount}/${res.totalFunctions} compliant functions (CC <= 10, LOC <= 40)`,
    };
  }
  const failure = formatQualityGateFailure(res);
  return {
    name: 'Quality Gate (Complexity & Maintainability)',
    status: 'FAILED',
    message: failure.message,
    remediation: failure.remediation,
  };
}

export function auditTraceabilityGate(rootDir: string): PreflightGateSummary {
  const res = verifyTraceability({ rootDir });
  if (res.success) {
    return {
      name: '360° Traceability (Reverse RTM)',
      status: 'PASSED',
      message: `${res.totalRequirements} requirements with 360° coverage (0 orphans)`,
    };
  }
  const orphanIds = res.orphans.map((o) => o.id).slice(0, 3).join(', ');
  return {
    name: '360° Traceability (Reverse RTM)',
    status: 'FAILED',
    message: `${res.orphanCount} orphan requirement(s) (${orphanIds})`,
    remediation: 'Link orphan requirements to their components in arc42 or test suites.',
  };
}

export function auditGovernanceGate(rootDir: string): PreflightGateSummary {
  const res = verifyTasksGovernance({ rootDir });
  if (res.success) {
    return {
      name: 'Tasks Governance & Autonomy Classification',
      status: 'PASSED',
      message: `${res.totalTasks} tasks audited and compliant with autonomy modes`,
    };
  }
  return {
    name: 'Tasks Governance & Autonomy Classification',
    status: 'FAILED',
    message: `${res.violations.length} governance violation(s) detected`,
    remediation: 'Review tasks.md to assign verifiable criteria and valid autonomy modes.',
  };
}

export function auditTestingGate(rootDir: string): PreflightGateSummary {
  const res = verifyTestingCoverage({ rootDir });
  if (res.success) {
    return {
      name: 'Test Coverage in Requirements & Tasks',
      status: 'PASSED',
      message: `${res.passedRequirements}/${res.totalRequirements} reqs and ${res.passedTasks}/${res.totalTasks} tasks verified`,
    };
  }
  return {
    name: 'Test Coverage in Requirements & Tasks',
    status: 'FAILED',
    message: `${res.failedRequirements} req(s) and ${res.failedTasks} task(s) without verifiable tests`,
    remediation: 'Add executable tests (.spec or .feature) for pending requirements and tasks.',
  };
}

export function formatLicenseFailure(
  res: ReturnType<typeof verifyLicenses>
): { message: string; remediation: string } {
  if (res.violations.length > 0) {
    const badPkgs = res.violations.map((v) => `${v.packageName} (${v.license})`).slice(0, 2).join(', ');
    return { message: `${res.violations.length} prohibited license(s) detected: ${badPkgs}`, remediation: 'Replace packages with restricted licenses or request approval in license-policy.yaml.' };
  }
  const vulns = res.vulnerabilities ?? [];
  if (vulns.length > 0) {
    const bad = vulns.map((v) => `${v.id} (${v.packageName})`).slice(0, 2).join(', ');
    return { message: `${vulns.length} blocking vulnerability(ies) detected: ${bad}`, remediation: 'Upgrade vulnerable dependencies or record VEX statements in license-policy.yaml.' };
  }
  return { message: 'License or vulnerability policy gate failed', remediation: 'Run aisdlc verify licenses for detailed diagnostics.' };
}

export function auditLicensesGate(rootDir: string, vuln?: boolean): PreflightGateSummary {
  const res = verifyLicenses({
    rootDir,
    ...(vuln !== undefined ? { scanVulnerabilities: vuln } : {}),
  });
  if (res.success) {
    return {
      name: 'Open Source License Governance',
      status: 'PASSED',
      message: `${res.permittedCount} dependencies compliant with license-policy.yaml`,
    };
  }
  const failure = formatLicenseFailure(res);
  return {
    name: 'Open Source License Governance',
    status: 'FAILED',
    message: failure.message,
    remediation: failure.remediation,
  };
}

export function auditSchemasGate(rootDir: string): PreflightGateSummary {
  const res = verifyArtifactsSchemas({ rootDir });
  if (res.success) {
    return {
      name: 'JSON Schemas Compliance (Draft 2020-12)',
      status: 'PASSED',
      message: `${res.validCount}/${res.totalEvaluated} artifacts compliant with their schemas`,
    };
  }
  const firstViolation = res.violations[0]?.message || 'Invalid structure';
  return {
    name: 'JSON Schemas Compliance (Draft 2020-12)',
    status: 'FAILED',
    message: `${res.invalidCount} artifact(s) do not comply with JSON schema: ${firstViolation}`,
    remediation: "Run 'aisdlc verify schemas' to audit and fix required fields.",
  };
}

export function auditSecretsGate(rootDir: string): PreflightGateSummary {
  const res = verifySecrets({ rootDir });
  if (res.success) {
    return {
      name: 'Secrets and Credentials Detection (Gitleaks Gate)',
      status: 'PASSED',
      message: `${res.totalFilesScanned} clean files (0 secrets or exposed credentials)`,
    };
  }
  const firstFinding = res.findings[0];
  const findingMsg = firstFinding ? ` (e.g. ${firstFinding.ruleId} in ${firstFinding.relPath}:${firstFinding.lineNumber})` : '';
  return {
    name: 'Secrets and Credentials Detection (Gitleaks Gate)',
    status: 'FAILED',
    message: `${res.findingsCount} exposed credential(s) or key(s)${findingMsg}`,
    remediation: 'Revoke exposed tokens, store them in environment variables, or use // ai-sdlc:allow-secret.',
  };
}

export function formatSecurityErrors(secRes: ReturnType<typeof verifySecrets>, sastRes: ReturnType<typeof verifySast>): string {
  const errors: string[] = [];
  if (!secRes.success) {
    const f = secRes.findings[0];
    errors.push(
      f
        ? `${secRes.findingsCount} secret(s) (e.g. ${f.ruleId} in ${f.relPath}:${f.lineNumber})`
        : `${secRes.findingsCount} secret(s) or expired suppression(s) detected`
    );
  }
  if (!sastRes.success) {
    const v = sastRes.violations[0];
    errors.push(
      v
        ? `${sastRes.violationsCount} SAST violation(s) (e.g. ${v.ruleId} in ${v.relPath}:${v.lineNumber})`
        : `${sastRes.violationsCount} SAST violation(s) or expired/invalid suppression(s) detected`
    );
  }
  return errors.join('; ');
}

export function auditSecurityGate(rootDir: string): PreflightGateSummary {
  const secRes = verifySecrets({ rootDir });
  const sastRes = verifySast({ rootDir });

  if (secRes.success && sastRes.success) {
    return {
      name: 'Shift-Left Security (Gitleaks Secrets & SAST)',
      status: 'PASSED',
      message: `${secRes.totalFilesScanned} clean files (0 secrets, 0 vulnerabilities)`,
    };
  }

  return {
    name: 'Shift-Left Security (Gitleaks Secrets & SAST)',
    status: 'FAILED',
    message: formatSecurityErrors(secRes, sastRes),
    remediation: "Run 'aisdlc verify security' and resolve credentials or vulnerable patterns.",
  };
}

export function auditDuplicatesGate(rootDir: string): PreflightGateSummary {
  const res = verifyArtifactDuplicates({ rootDir });
  if (res.success) {
    return {
      name: 'Duplicate Requirements & Redundancy',
      status: 'PASSED',
      message: `${res.totalRequirements} requirements evaluated (0 collisions, ${res.warningCount} warnings)`,
    };
  }
  const firstErr = res.issues.find((i) => i.severity === 'ERROR')?.message || 'Collision detected';
  return {
    name: 'Duplicate Requirements & Redundancy',
    status: 'FAILED',
    message: `${res.errorCount} duplication error(s): ${firstErr}`,
    remediation: "Run 'aisdlc verify duplicates' and resolve duplicate requirement IDs or statements.",
  };
}

export function auditFrictionGate(rootDir: string): PreflightGateSummary {
  const res = verifyProgressiveFriction({ rootDir });
  if (res.success) {
    return {
      name: 'Progressive Friction & Anti-Bypass Guardrails',
      status: 'PASSED',
      message: `Profile '${res.profile}' compliant (${res.evaluatedFiles.length} evaluated paths)`,
    };
  }
  const firstViolation = res.bypassedRules[0] || res.errors[0] || 'Anti-bypass guardrail triggered';
  return {
    name: 'Progressive Friction & Anti-Bypass Guardrails',
    status: 'FAILED',
    message: firstViolation,
    remediation: "Reclassify change profile to 'minor' or 'major', or revert protected path changes.",
  };
}

export function auditPrivacyGate(rootDir: string): PreflightGateSummary {
  const res = verifyPrivacy({ rootDir });
  if (res.success) {
    return {
      name: 'Data Protection & Privacy-by-Design (GDPR/PII-SAST)',
      status: 'PASSED',
      message: `${res.totalFilesScanned} clean files (${res.dataAssetsCount} data assets, ${res.ropaRecordsCount} ROPA records, 0 violations)`,
    };
  }
  const first = res.violations[0];
  const detail = first ? ` (e.g. ${first.ruleId} in ${first.relPath})` : '';
  return {
    name: 'Data Protection & Privacy-by-Design (GDPR/PII-SAST)',
    status: 'FAILED',
    message: `${res.violationsCount} privacy violation(s) detected${detail}`,
    remediation: "Run 'aisdlc verify privacy' and mask PII or register ROPA / retention policies.",
  };
}

export function auditArchitectureGate(rootDir: string): PreflightGateSummary {
  const res = verifyArchitectureCoverage({ rootDir });
  if (res.success) {
    return {
      name: 'Architecture Verification & Boundaries (Gate 15)',
      status: 'PASSED',
      message: `${res.compliantArtifacts}/${res.evaluatedArtifacts} compliant architecture artifacts (0 violations)`,
    };
  }
  const first = res.violations[0];
  const detail = first ? ` (e.g. ${first.code} in ${first.file})` : '';
  return {
    name: 'Architecture Verification & Boundaries (Gate 15)',
    status: 'FAILED',
    message: `${res.violations.length} architecture violation(s) detected${detail}`,
    remediation: "Run 'aisdlc verify architecture' and resolve verification linkage or boundary violations.",
  };
}

export function auditTestQualityGate(rootDir: string): PreflightGateSummary {
  const res = verifyTestQuality({ rootDir });
  if (res.success) {
    return {
      name: 'Anti-Vacuous Test Quality (Gate 16)',
      status: 'PASSED',
      message: `${res.testsAnalyzed} tests analyzed across ${res.filesScanned} files (0 violations)`,
    };
  }
  const first = res.violations[0];
  const detail = first ? ` (e.g. ${first.code} in ${first.file})` : '';
  return {
    name: 'Anti-Vacuous Test Quality (Gate 16)',
    status: 'FAILED',
    message: `${res.violationsCount} vacuous test violation(s) detected${detail}`,
    remediation: "Run 'aisdlc verify test-quality' and replace tautological, empty or assertionless tests with real assertions.",
  };
}

export function renderGateBadge(status: string): string {
  if (status === 'PASSED') return pc.green('✔ PASSED    ');
  if (status === 'FIXED') return pc.cyan('🔧 AUTO-FIX ');
  return pc.red('✖ FAILED    ');
}

export function renderRemediations(failedGates: PreflightGateSummary[]): void {
  console.log(pc.bold(pc.red('\n------------------------------------------------------------------------------')));
  console.log(pc.bold(pc.red('  REQUIRED ACTIONS TO RESOLVE BLOCKING ERRORS:')));
  console.log(pc.bold(pc.red('------------------------------------------------------------------------------')));
  failedGates.forEach((g, idx) => {
    console.log(`  ${pc.bold(String(idx + 1))}. ${pc.yellow(g.name)}:`);
    console.log(`     👉 ${pc.bold(g.remediation || 'Review affected files.')}`);
  });
  console.log(pc.bold(pc.red('\n⛔ VERDICT: PRE-FLIGHT BLOCKED (EXIT 1)\n')));
}

export function printDashboardHeader(autoFixExecuted: boolean, gherkinCount: number, digestsCount: number): void {
  console.log(pc.bold(pc.cyan('\n==============================================================================')));
  console.log(pc.bold(pc.cyan('             AI-SDLC: CONSOLIDATED PRE-FLIGHT DASHBOARD (aisdlc check)        ')));
  console.log(pc.bold(pc.cyan('==============================================================================\n')));

  if (autoFixExecuted) {
    console.log(pc.bold(`  ${pc.magenta('AUTO-FIX MODE ACTIVE:')} Non-destructive preliminary syncs applied:`));
    console.log(`    - Gherkin features synchronized: ${pc.bold(String(gherkinCount))}`);
    console.log(`    - SHA-256 digests synchronized:  ${pc.bold(String(digestsCount))}\n`);
  }
}

export function printDashboardFooter(isPassed: boolean): void {
  if (isPassed) {
    console.log(pc.bold(pc.green('\n==============================================================================')));
    console.log(pc.bold(pc.green('✨ VERDICT: PRE-FLIGHT PASSED (EXIT 0) - Repository ready for Pull Request')));
    console.log(pc.bold(pc.green('==============================================================================\n')));
  }
}

export function renderDashboard(
  gates: PreflightGateSummary[],
  autoFixExecuted: boolean,
  gherkinCount: number,
  digestsCount: number
): void {
  printDashboardHeader(autoFixExecuted, gherkinCount, digestsCount);

  for (const gate of gates) {
    console.log(`  [${renderGateBadge(gate.status)}] ${pc.bold(gate.name)}`);
    console.log(`               ${pc.dim(gate.message)}`);
  }

  const failedGates = gates.filter((g) => g.status === 'FAILED');
  if (failedGates.length > 0) {
    renderRemediations(failedGates);
  } else {
    printDashboardFooter(true);
  }
}

export function collectPreflightGates(
  rootDir: string,
  fix: boolean,
  gherkinCount: number,
  digestsCount: number,
  vuln?: boolean
): PreflightGateSummary[] {
  return [
    auditGherkinGate(rootDir, fix && gherkinCount > 0),
    auditPdacGate(rootDir, fix && digestsCount > 0),
    auditQualityGate(rootDir),
    auditTraceabilityGate(rootDir),
    auditGovernanceGate(rootDir),
    auditTestingGate(rootDir),
    auditLicensesGate(rootDir, vuln),
    auditSchemasGate(rootDir),
    auditDuplicatesGate(rootDir),
    auditFrictionGate(rootDir),
    auditSecurityGate(rootDir),
    auditPrivacyGate(rootDir),
    auditArchitectureGate(rootDir),
    auditTestQualityGate(rootDir),
  ];
}

export function emitCheckJson(result: PreflightCheckResult): void {
  const payload = {
    command: 'check',
    success: result.success,
    exitCode: result.success ? 0 : 1,
    autoFixExecuted: result.autoFixExecuted,
    gherkinSynced: result.gherkinSynced,
    digestsSynced: result.digestsSynced,
    gates: result.gates,
  };
  console.log(JSON.stringify(payload, null, 2));
}

export function applyAutoFix(rootDir: string, isSilent: boolean, fix?: boolean): { gherkinCount: number; digestsCount: number } {
  if (!fix) return { gherkinCount: 0, digestsCount: 0 };
  const res = runAutoFix(rootDir, isSilent);
  return { gherkinCount: res.gherkinCount, digestsCount: res.digestsCount };
}

export function executePreflightCheck(options: CheckCommandOptions = {}): PreflightCheckResult {
  const rootDir = options.root || process.cwd();
  const useJson = isJsonOutput(options);
  const isSilent = Boolean(options.silent || useJson);
  const { gherkinCount, digestsCount } = applyAutoFix(rootDir, isSilent, options.fix);

  const gates = collectPreflightGates(rootDir, Boolean(options.fix), gherkinCount, digestsCount, options.vuln);
  const success = gates.every((g) => g.status === 'PASSED' || g.status === 'FIXED');

  if (!isSilent) {
    renderDashboard(gates, Boolean(options.fix), gherkinCount, digestsCount);
  }

  const result: PreflightCheckResult = {
    success,
    autoFixExecuted: Boolean(options.fix),
    gherkinSynced: gherkinCount,
    digestsSynced: digestsCount,
    gates,
  };

  if (useJson) {
    emitCheckJson(result);
  }

  return result;
}

export function runCheck(options: CheckCommandOptions = {}): boolean {
  const result = executePreflightCheck(options);
  return result.success;
}


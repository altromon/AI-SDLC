/**
 * AI-SDLC: Immutable Shrink-Only v5 Ratchet Evaluator
 * Cites: FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET, SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT, TSK-083-05
 */

import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';

export const LEGACY_PDAC_V5_COMPILED_IDS: ReadonlySet<string> = new Set([
  'ACT-001', 'FR-001', 'QR-001', 'UC-001', 'BR-001', 'TERM-001', 'BC-001', 'JRN-001',
  'FR-009-RUNTIME-OBSERVABILITY-001', 'FR-025-STRUCTURED-JSON-VERIFY-001', 'FR-026-AGENT-NATIVE-CONFIGS-001',
  'FR-027-ENV-OUTPUT-JSON-001', 'FR-027-NORMALIZE-IDE-RULESETS-001', 'FR-028-NATIVE-MCP-SERVER-001',
  'FR-029-EXPERT-USER-AGENT-001', 'FR-030-INIT-AGENT-SCAFFOLDING-001', 'FR-031-WORKFLOW-AGENT-HANDOFF-001',
  'FR-033-ARCHITECTURE-TEMPLATES-001', 'FR-036-QUALITY-BASELINE-RATCHET-001', 'FR-037-SDD-INTEGRATE-CONCURRENCY-001',
  'FR-038-SECURITY-SUPPRESSION-AUDIT-001', 'FR-039-SCA-VULNERABILITY-DETECTION-001', 'FR-040-RELEASE-SUPPLY-CHAIN-PROVENANCE-001',
  'FR-041-BOUNDED-CONTEXT-TEMPLATE-001', 'FR-042-BOUNDED-CONTEXTS-AND-DOCS-001', 'FR-043-SARIF-SECURITY-REPORTING-001',
  'FR-044-REPRODUCIBILITY-CANONICAL-ORDERING-001', 'FR-045-PDAC-SCHEMA-FAIL-CLOSED-001', 'FR-046-NATIVE-SDK-CLI-AST-001',
  'FR-047-MCP-SERVER-HARDENING-DLP-001', 'FR-050-IDE-AGENT-TOOLS-MCP-001', 'FR-051-GHERKIN-POLYGLOT-SCAFFOLD-001',
  'FR-051-REGULATORY-COMPLIANCE-BUNDLE-001', 'FR-052-CLI-DOCTOR-001', 'FR-053-CLI-MIGRATE-001',
  'FR-054-SCA-MAVEN-LICENSE-PURL-FIX-001', 'FR-055-SCA-OFFLINE-LICENSE-RESOLUTION-001', 'FR-056-SCA-SBOM-INGESTION-001',
  'FR-057-SARIF-SAST-INGESTION-001', 'FR-058-POLYGLOT-PII-LOGGING-001', 'FR-059-POLYGLOT-CLI-ORCHESTRATION-001',
  'FR-060-DOCTOR-SECURITY-TOOLS-001', 'FR-061-INCREMENT-PROFILE-AND-SEMVER-GUARD-001', 'FR-063-UI-E2E-MODALITY-GATE-001',
  'FR-064-REASONING-EFFORT-TRAILER-001', 'FR-065-CODE-GRAPH-REPO-MAP-001', 'FR-065-TASK-CONTEXT-PACKER-001',
  'FR-066-CONTEXT-BUDGET-AND-RULES-CONSISTENCY-001', 'FR-066-MULTILANG-GRAPH-RESOLUTION-001', 'FR-068-LANGUAGE-AGNOSTIC-TEST-STACK-001',
  'FR-069-LANGUAGE-AGNOSTIC-CODING-RULES-001', 'FR-070-BDD-STEP-LANGUAGE-SYNC-001', 'FR-071-GHERKIN-SCAFFOLD-POLYGLOT-FIX-001',
  'FR-072-POLYGLOT-REGISTRY-BDD-JVM-CPP-001', 'FR-073-EXECUTABLE-STRICT-CODING-RULES-001', 'FR-074-POLYGLOT-LINTER-VERIFY-ALL-001',
  'FR-075-POLYGLOT-CODING-RULES-ANTIBYPASS-001', 'FR-076-GHERKIN-RESOLVER-MCP-PARITY-001', 'FR-077-POLYGLOT-VERIFY-PARITY-001',
  'FR-078-INSPECTOR-CODE-GRAPH-001', 'FR-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS-001', 'FR-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS-001',
  'FR-081-UNIFY-YAML-FRONTMATTER-CITATIONS-001', 'PRIV-REQ-058-POLYGLOT-LOG-MASKING-001', 'PRIV-REQ-065-CODE-GRAPH-DATA-MINIMIZATION-001',
  'SEC-REQ-051-KEYLESS-IDENTITY-VERIFICATION-001', 'SEC-REQ-051-SENSITIVE-DATA-FILTER-001', 'SEC-REQ-051-TAMPER-RESISTANT-ATTESTATION-001',
  'SEC-REQ-052-NO-SECRET-LEAK-DIAGNOSTICS-001', 'SEC-REQ-052-RESILIENT-DIAGNOSTIC-TIMEOUTS-001', 'SEC-REQ-052-SAFE-TOOLCHAIN-PROBE-001',
  'SEC-REQ-052-TAMPER-RESISTANT-HOOK-VERIFICATION-001', 'SEC-REQ-053-ATOMIC-ROLLBACK-001', 'SEC-REQ-053-NON-DESTRUCTIVE-BACKUP-001',
  'SEC-REQ-053-PATH-TRAVERSAL-DEFENSE-001', 'SEC-REQ-053-POLICY-RATCHET-PRESERVATION-001', 'SEC-REQ-055-CLI-HIJACK-RESISTANCE-001',
  'SEC-REQ-055-OUTPUT-SANITIZATION-INTEGRITY-001', 'SEC-REQ-055-SAFE-EXEC-HARDENING-001', 'SEC-REQ-055-SBOM-INGESTION-SAFETY-001',
  'SEC-REQ-057-SARIF-INGESTION-SAFETY-001', 'SEC-REQ-057-SARIF-OUTPUT-SANITIZATION-001', 'SEC-REQ-059-CLI-ORCHESTRATION-SAFETY-001',
  'SEC-REQ-065-BOUNDED-GRAPH-TRAVERSAL-001', 'SEC-REQ-065-CODE-GRAPH-FS-JAIL-001', 'SEC-REQ-065-CODE-GRAPH-SAFE-EXEC-001',
  'SEC-REQ-DETERMINISTIC-VERIFY', 'UC-025-STRUCTURED-JSON-VERIFY', 'UC-026-AGENT-NATIVE-CONFIGS', 'UC-027-ENV-OUTPUT-JSON',
  'UC-028-NATIVE-MCP-SERVER', 'UC-029-EXPERT-USER-AGENT', 'UC-030-INIT-AGENT-SCAFFOLDING', 'UC-031-WORKFLOW-AGENT-HANDOFF',
  'UC-033-ARCHITECTURE-TEMPLATES', 'UC-036-QUALITY-BASELINE-RATCHET', 'UC-037-SDD-INTEGRATE-CONCURRENCY', 'UC-038-SECURITY-SUPPRESSION-AUDIT',
  'UC-039-SCA-VULNERABILITY-DETECTION', 'UC-040-RELEASE-SUPPLY-CHAIN-PROVENANCE', 'UC-041-BOUNDED-CONTEXT-TEMPLATE',
  'UC-042-BOUNDED-CONTEXTS-AND-DOCS', 'UC-043-SARIF-SECURITY-REPORTING', 'UC-047-MCP-SERVER-HARDENING-DLP',
  'UC-051-REGULATORY-COMPLIANCE-BUNDLE', 'UC-052-CLI-DOCTOR', 'UC-053-CLI-MIGRATE', 'UC-054-SCA-MAVEN-LICENSE-PURL-FIX',
  'UC-055-SCA-OFFLINE-LICENSE-RESOLUTION', 'UC-056-SCA-SBOM-INGESTION', 'UC-057-SARIF-SAST-INGESTION',
  'UC-058-POLYGLOT-PII-LOGGING', 'UC-059-POLYGLOT-CLI-ORCHESTRATION', 'UC-060-DOCTOR-SECURITY-TOOLS',
  'UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD', 'UC-063-UI-E2E-MODALITY-GATE', 'UC-064-REASONING-EFFORT-TRAILER',
  'UC-065-CODE-GRAPH-CONTEXT', 'UC-066-CONTEXT-BUDGET-AND-RULES-CONSISTENCY', 'UC-066-MULTILANG-CODE-GRAPH-RESOLUTION',
  'UC-068-LANGUAGE-AGNOSTIC-TEST-STACK', 'UC-069-LANGUAGE-AGNOSTIC-CODING-RULES', 'UC-070-BDD-STEP-LANGUAGE-SYNC',
  'UC-071-GHERKIN-SCAFFOLD-POLYGLOT-FIX', 'UC-072-POLYGLOT-REGISTRY-BDD-JVM-CPP', 'UC-073-EXECUTABLE-STRICT-CODING-RULES',
  'UC-074-POLYGLOT-LINTER-VERIFY-ALL', 'UC-075-POLYGLOT-CODING-RULES-ANTIBYPASS', 'UC-076-GHERKIN-RESOLVER-MCP-PARITY',
  'UC-077-POLYGLOT-VERIFY-PARITY', 'UC-078-INSPECTOR-CODE-GRAPH', 'UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS',
  'UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS', 'UC-081-UNIFY-YAML-FRONTMATTER-CITATIONS', 'UC-OBS-001',
  'UC-STREAM-TELEMETRY', 'FR-TELEMETRY-STREAM-001', 'QR-LATENCY-REALTIME', 'SEC-REQ-MTLS-STREAM',
  'ACT-AI-AGENT', 'ACT-HUMAN-ENGINEER', 'ACT-PRODUCT-OWNER', 'ACT-TECH-LEAD',
  'BC-AGENT-INTERFACE', 'BC-AI-SDLC-GOVERNANCE', 'BC-OPERATOR-INTERFACE',
  'BR-SCA-EXTERNAL-CLI-SAFE-EXECUTION', 'BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY', 'BR-SPEC-TRACEABILITY-INVARIANT',
  'JRN-AI-ASSISTED-SDLC',
  'ACT-AUTONOMOUS-UAV', 'ACT-DRONE-OPERATOR', 'BR-TELEMETRY-VALIDITY', 'JRN-UAV-SURVEILLANCE',
]);

export const LEGACY_PDAC_V5_SDD_CHANGE_DIRS: ReadonlySet<string> = new Set([
  'chg-001-telemetry-ingestion', 'chg-002-fast-patch', 'chg-009-runtime-observability',
  'chg-025-structured-json-verify', 'chg-026-agent-native-configs', 'chg-027-env-output-json',
  'chg-027-normalize-ide-rulesets', 'chg-028-native-mcp-server', 'chg-029-expert-user-agent',
  'chg-030-init-agent-scaffolding', 'chg-031-workflow-agent-handoff', 'chg-033-architecture-templates',
  'chg-034-optimize-qa-agent-with-mandatory-e2e-and-ui-testing', 'chg-036-quality-baseline-ratchet',
  'chg-037-sdd-integrate-concurrency', 'chg-038-security-suppression-audit', 'chg-039-sca-vulnerability-detection',
  'chg-040-release-supply-chain-provenance', 'chg-041-bounded-context-template', 'chg-042-bounded-contexts-and-docs',
  'chg-043-sarif-security-reporting', 'chg-044-reproducibility-canonical-ordering', 'chg-045-pdac-schema-fail-closed',
  'chg-046-native-sdk-cli-ast', 'chg-047-mcp-server-hardening-dlp', 'chg-049-node-lts-runtime-and-ci',
  'chg-050-ide-agent-tools-mcp', 'chg-051-gherkin-polyglot-scaffold', 'chg-051-regulatory-compliance-bundle',
  'chg-052-cli-doctor', 'chg-053-cli-migrate', 'chg-054-sca-maven-license-and-purl-fix',
  'chg-055-sca-offline-license-resolution', 'chg-056-sca-sbom-ingestion', 'chg-057-sarif-sast-ingestion',
  'chg-058-polyglot-pii-logging', 'chg-059-polyglot-cli-orchestration', 'chg-060-doctor-security-tools',
  'chg-061-increment-profile-and-semver-guard', 'chg-062-strict-coverage-gate', 'chg-063-ui-e2e-modality-gate',
  'chg-064-reasoning-effort-trailer', 'chg-065-code-graph-task-context', 'chg-066-context-budget-and-rules-consistency',
  'chg-066-multilang-code-graph-resolution', 'chg-067-semver-friction-profiles', 'chg-068-language-agnostic-test-stack',
  'chg-069-language-agnostic-coding-rules', 'chg-070-bdd-step-language-sync', 'chg-071-gherkin-scaffold-polyglot-fix',
  'chg-072-polyglot-registry-bdd-jvm-cpp', 'chg-073-executable-strict-coding-rules', 'chg-074-polyglot-linter-verify-all',
  'chg-075-polyglot-coding-rules-antibypass', 'chg-076-gherkin-resolver-mcp-parity', 'chg-077-polyglot-verify-parity',
  'chg-078-inspector-code-graph', 'chg-079-sca-recursive-doctor-toolchains', 'chg-080-align-skills-agent-templates-prose-digests',
  'chg-081-unify-yaml-frontmatter-citations',
]);

export function isLegacySddChangeRel(relPath: string, legacyIds: ReadonlySet<string>): boolean {
  if (legacyIds.size === 0) return false;
  const match = relPath.replace(/\\/g, '/').match(/^specs\/changes\/(?:active|completed)\/([^/]+)\//);
  return Boolean(match && LEGACY_PDAC_V5_SDD_CHANGE_DIRS.has(match[1]));
}

export interface RatchetViolation {
  code: string;
  id?: string;
  message: string;
}

export interface PdacV5RatchetResult {
  valid: boolean;
  ratchetViolations: RatchetViolation[];
  exemptCount: number;
}

export function resolveGitBaseRef(rootDir: string): string | null {
  for (const branch of ['origin/main', 'main']) {
    try {
      execFileSync('git', ['rev-parse', '--verify', '--quiet', branch], { cwd: rootDir, stdio: 'ignore' });
      return branch;
    } catch {
      // Base ref not present
    }
  }
  return null;
}

export function readGitBaseRatchetIds(rootDir: string): Set<string> | null {
  const baseRef = resolveGitBaseRef(rootDir);
  const refs = baseRef
    ? [`${baseRef}:pdac-v5-ratchet.json`, `${baseRef}:specs/product/pdac-v5-ratchet.json`]
    : ['HEAD:pdac-v5-ratchet.json', 'HEAD:specs/product/pdac-v5-ratchet.json'];
  for (const ref of refs) {
    let raw: string;
    try {
      raw = execFileSync('git', ['show', ref], { cwd: rootDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    } catch {
      continue;
    }
    try {
      const parsed = JSON.parse(raw) as { exemptions?: unknown };
      return Array.isArray(parsed.exemptions) ? new Set(parsed.exemptions.map(String)) : new Set();
    } catch {
      return new Set();
    }
  }
  return null;
}

/**
 * Reads exempted legacy IDs from pdac-v5-ratchet.json if present.
 */
export function readRatchetExemptions(rootDir: string): ReadonlySet<string> {
  const ratchetPath = path.join(rootDir, 'pdac-v5-ratchet.json');
  const legacyPath = path.join(rootDir, 'specs', 'product', 'pdac-v5-ratchet.json');
  const target = fs.existsSync(ratchetPath) ? ratchetPath : legacyPath;
  if (!fs.existsSync(target)) return new Set();
  try {
    const parsed = JSON.parse(fs.readFileSync(target, 'utf8')) as { exemptions?: unknown };
    return new Set(Array.isArray(parsed.exemptions) ? parsed.exemptions.map(String) : []);
  } catch {
    return new Set();
  }
}

export function resolveRatchetPath(rootDir: string): string | null {
  const rootRatchet = path.join(rootDir, 'pdac-v5-ratchet.json');
  if (fs.existsSync(rootRatchet)) return rootRatchet;
  const specRatchet = path.join(rootDir, 'specs', 'product', 'pdac-v5-ratchet.json');
  return fs.existsSync(specRatchet) ? specRatchet : null;
}

export function collectRatchetViolations(exemptions: string[], baseIds: Set<string> | null): RatchetViolation[] {
  const violations: RatchetViolation[] = [];
  for (const id of exemptions) {
    if (!LEGACY_PDAC_V5_COMPILED_IDS.has(id)) {
      violations.push({ code: 'RATCHET002', id, message: `ID '${id}' is not in compiled pre-CHG-083 ReadonlySet` });
    }
    if (baseIds && !baseIds.has(id)) {
      violations.push({ code: 'RATCHET003', id, message: `Ratchet expansion detected: '${id}' not in Git base` });
    }
  }
  return violations;
}

/**
 * Evaluates specs/product/pdac-v5-ratchet.json against the compiled ReadonlySet and Git-base subset invariant.
 */
export function evaluatePdacV5Ratchet(options: { rootDir?: string } = {}): PdacV5RatchetResult {
  const rootDir = options.rootDir || process.cwd();
  const ratchetPath = resolveRatchetPath(rootDir);
  if (!ratchetPath) return { valid: true, ratchetViolations: [], exemptCount: 0 };

  let parsed: { exemptions?: unknown };
  try {
    parsed = JSON.parse(fs.readFileSync(ratchetPath, 'utf8')) as { exemptions?: unknown };
  } catch {
    return { valid: false, ratchetViolations: [{ code: 'RATCHET001', message: 'Malformed pdac-v5-ratchet.json' }], exemptCount: 0 };
  }

  const exemptions = Array.isArray(parsed.exemptions) ? parsed.exemptions.map(String) : [];
  const violations = collectRatchetViolations(exemptions, readGitBaseRatchetIds(rootDir));
  return { valid: violations.length === 0, ratchetViolations: violations, exemptCount: exemptions.length };
}

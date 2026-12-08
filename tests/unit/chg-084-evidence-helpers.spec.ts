/**
 * AI-SDLC: CHG-084 Unit Tests — Evidence Helper Functions & CLI Surface
 * Cites: TSK-084-03, TSK-084-04, FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE, SEC-REQ-084-02-TAMPER-EVIDENT-VERIFICATION-EVIDENCE-AND-FRESHNESS-GUARD
 * Tag: @FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE @TSK-084-03 @TSK-084-04
 */

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { contentDigestFile } from '../../packages/core/src/pdac/digest.js';
import type { ParsedProductArtifact } from '../../packages/core/src/pdac/validators-baseline.js';
import {
  checkActiveSbCompleteness,
  checkEvidenceCitationTargetKind,
  checkEvidenceEntryFreshness,
  checkEvidenceTargetAndTestId,
  checkSingleCitationFreshness,
  checkSingleEvidenceEntryTarget,
  hasPrototypePollutionKey,
  parseBoundedEvidenceJson,
  verifyVerificationEvidenceFile,
} from '../../packages/core/src/pdac/validators-citations-evidence.js';
import {
  appendVerificationEvidenceResults,
  buildVerificationEvidence,
  loadExistingEvidenceDocument,
  parseTableRowCells,
  readEscapedTableChar,
  resetVerificationEvidence,
  resolveGitRevision,
  writeVerificationEvidence,
} from '../../packages/core/src/verifiers/bdd-runner.js';
import { evaluateEvidenceEnforcement, resolveExecutionGates } from '../../packages/core/src/verifiers/testing-coverage.js';
import {
  buildTestingViolations,
  mapEvidenceViolations,
  mapFlowViolations,
  printTestingFailures,
  printVerificationEvidenceFailures,
  runVerifyTesting,
} from '../../packages/cli/src/commands/verify.js';

describe('@FR-084-03 @TSK-084-03 @TSK-084-04: Verification Evidence Helpers & CLI Surface', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-chg084-helpers-'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('readEscapedTableChar and parseTableRowCells handle escaped pipes, backslashes, and newlines', () => {
    expect(readEscapedTableChar('\\|x', 0)).toEqual({ ch: '|', step: 2 });
    expect(readEscapedTableChar('\\\\x', 0)).toEqual({ ch: '\\', step: 2 });
    expect(readEscapedTableChar('\\nx', 0)).toEqual({ ch: '\n', step: 2 });
    expect(readEscapedTableChar('abc', 1)).toEqual({ ch: 'b', step: 1 });
    expect(parseTableRowCells('| a \\| b | c \\\\ d | e\\nf |')).toEqual(['a | b', 'c \\ d', 'e\nf']);
    expect(parseTableRowCells('plain1 | plain2')).toEqual(['plain1', 'plain2']);
  });

  it('resolveGitRevision, loadExistingEvidenceDocument, appendVerificationEvidenceResults, and resetVerificationEvidence work deterministically', () => {
    expect(resolveGitRevision(tmpDir)).toBe('0'.repeat(40));

    const sbDir = path.join(tmpDir, 'specs', 'product', 'behaviours');
    fs.mkdirSync(sbDir, { recursive: true });
    const sbPath = path.join(sbDir, 'SB-084-HELPER.md');
    fs.writeFileSync(sbPath, '---\nid: SB-084-HELPER\ntype: structured-behaviour\ntitle: Helper\nstatus: active\nwhen: x\nthen:\n  - y\n---\n', 'utf-8');
    const digest = contentDigestFile(sbPath);

    const outPath = path.join(tmpDir, 'reports', 'verification-evidence.json');
    expect(loadExistingEvidenceDocument(outPath)).toBeNull();

    appendVerificationEvidenceResults({
      rootDir: tmpDir,
      outputPath: outPath,
      provider: 'vitest-bdd',
      runId: 'run-1',
      results: [{ 'test-id': 't-1', level: 'domain', outcome: 'passed', citations: [{ id: 'SB-084-HELPER', digest }] }],
    });
    appendVerificationEvidenceResults({
      rootDir: tmpDir,
      outputPath: outPath,
      results: [{ 'test-id': 't-2', level: 'component', outcome: 'passed', citations: [{ id: 'SB-084-HELPER', digest }] }],
    });

    const loaded = loadExistingEvidenceDocument(outPath);
    expect(loaded?.results?.map((r) => r['test-id'])).toEqual(['t-1', 't-2']);

    resetVerificationEvidence(outPath, { rootDir: tmpDir });
    expect(fs.existsSync(outPath)).toBe(false);

    const doc = buildVerificationEvidence({ rootDir: tmpDir, results: [] });
    writeVerificationEvidence(doc, outPath, { rootDir: tmpDir });
    expect(fs.existsSync(outPath)).toBe(true);
  });

  it('hasPrototypePollutionKey, parseBoundedEvidenceJson, and citation/freshness helpers validate edge cases', () => {
    expect(hasPrototypePollutionKey(JSON.parse('{"__proto__": {"admin": true}}'))).toBe(true);
    expect(hasPrototypePollutionKey([{ constructor: {} }])).toBe(true);
    expect(hasPrototypePollutionKey({ ok: 'value' })).toBe(false);

    const badJsonPath = path.join(tmpDir, 'bad.json');
    fs.writeFileSync(badJsonPath, '{not-json', 'utf-8');
    expect(parseBoundedEvidenceJson(badJsonPath, 'bad.json').diagnostics[0]?.code).toBe('PRODUCT080');

    const protoPath = path.join(tmpDir, 'proto.json');
    fs.writeFileSync(protoPath, '{"__proto__": {}}', 'utf-8');
    expect(parseBoundedEvidenceJson(protoPath, 'proto.json').diagnostics[0]?.code).toBe('PRODUCT080');

    const sbDir = path.join(tmpDir, 'specs', 'product', 'behaviours');
    fs.mkdirSync(sbDir, { recursive: true });
    const sbPath = path.join(sbDir, 'SB-084-FRESH.md');
    fs.writeFileSync(sbPath, '---\nid: SB-084-FRESH\ntype: structured-behaviour\ntitle: Fresh\nstatus: active\nwhen: x\nthen:\n  - y\n---\n', 'utf-8');
    const digest = contentDigestFile(sbPath);

    const byId = new Map<string, ParsedProductArtifact>([
      ['SB-084-FRESH', { relFile: 'specs/product/behaviours/SB-084-FRESH.md', id: 'SB-084-FRESH', type: 'structured-behaviour', status: 'active', data: {}, body: '' }],
      ['ACT-1', { relFile: 'specs/product/actors/ACT-1.md', id: 'ACT-1', type: 'actor', status: 'active', data: {}, body: '' }],
    ]);

    expect(checkEvidenceCitationTargetKind('ev.json', 0, 0, 'ACT-1', byId)).toHaveLength(1);
    expect(checkSingleEvidenceEntryTarget('ev.json', { 'test-id': 'x', citations: [{ id: 'ACT-1' }] }, 0, byId, new Set())).toHaveLength(1);
    expect(checkEvidenceTargetAndTestId('ev.json', { results: [{ 'test-id': 'x', citations: [{ id: 'SB-084-FRESH' }] }] }, byId, new Set(['x']))).toHaveLength(1);

    const passedSb = new Set<string>();
    expect(checkSingleCitationFreshness(tmpDir, 'ev.json', 0, 0, { id: 'SB-084-FRESH', digest }, 'passed', byId, passedSb)).toEqual([]);
    expect(passedSb.has('SB-084-FRESH')).toBe(true);
    expect(checkSingleCitationFreshness(tmpDir, 'ev.json', 0, 0, { id: 'MISSING', digest }, 'passed', byId, passedSb)).toHaveLength(1);
    expect(checkEvidenceEntryFreshness(tmpDir, 'ev.json', { 'test-id': 't', outcome: 'failed', citations: [] }, 0, byId, passedSb)).toHaveLength(1);
    expect(checkActiveSbCompleteness(tmpDir, byId, new Set())).toHaveLength(1);
    expect(verifyVerificationEvidenceFile(tmpDir, '../escape.json')[0]?.code).toBe('AISDLC006');
  });

  it('evaluateEvidenceEnforcement and CLI verify testing helpers format diagnostics cleanly', () => {
    expect(evaluateEvidenceEnforcement(tmpDir, { enforceVerificationEvidence: false })).toBeUndefined();
    const enforced = evaluateEvidenceEnforcement(tmpDir, { enforceVerificationEvidence: true });
    expect(enforced?.some((d) => d.code === 'AISDLC006')).toBe(true);
    expect(resolveExecutionGates(tmpDir, { enforceVerificationEvidence: false }).gatesPassed).toBe(true);

    const flows = mapFlowViolations([
      { id: 'UC-1', file: 'uc.md', declaredFlows: ['alt'], coveredFlows: [], missingFlows: ['alt'], status: 'FALLO_SIN_PRUEBA' },
    ]);
    expect(flows).toHaveLength(1);

    const evViolations = mapEvidenceViolations([{ code: 'AISDLC006', severity: 'error', file: 'reports/verification-evidence.json', message: 'Missing', field: '/revision' }]);
    expect(evViolations[0]?.code).toBe('AISDLC006');

    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const mockResult = {
      success: false,
      totalRequirements: 0,
      passedRequirements: 0,
      failedRequirements: 0,
      totalTasks: 0,
      passedTasks: 0,
      failedTasks: 0,
      requirements: [],
      tasks: [],
      useCaseFlows: [],
      verificationEvidenceDiagnostics: [{ code: 'AISDLC006', severity: 'error', file: 'reports/verification-evidence.json', message: 'Missing' }],
      reportMarkdown: '',
    };
    expect(buildTestingViolations(mockResult)).toHaveLength(1);
    printVerificationEvidenceFailures(mockResult.verificationEvidenceDiagnostics);
    printTestingFailures(mockResult);
    expect(runVerifyTesting({ root: tmpDir, silent: true })).toBe(false);
    expect(logSpy).toHaveBeenCalled();
  });
});

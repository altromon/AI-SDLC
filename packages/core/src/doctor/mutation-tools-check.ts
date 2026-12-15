/**
 * AI-SDLC: Polyglot Mutation Testing Tools Health Check (FR-087-02)
 */

import { sanitizeDlpText } from '../security/dlp-sanitizer.js';
import type { CategoryReport, DiagnosticFinding, DoctorOptions } from '../types/doctor.js';
import type { MutationEngineId } from '../types/index.js';
import {
  MUTATION_ENGINE_REGISTRY,
  detectMutationEngineTargets,
  probeMutationEngineAvailability,
} from '../verifiers/mutation-runner.js';
import { redactSensitiveDiagnostics } from '../verifiers/tool-installer.js';

function sanitizeFindingText(text: string, rootDir: string): string {
  const redacted = redactSensitiveDiagnostics(text, rootDir);
  return sanitizeDlpText(redacted).sanitizedText;
}

export function buildMissingMutationToolFinding(
  engine: MutationEngineId,
  rootDir: string
): DiagnosticFinding {
  const spec = MUTATION_ENGINE_REGISTRY.get(engine)!;
  const idSuffix = engine.toUpperCase().replace(/-/g, '_');
  return {
    id: `WARN_MUTATION_TOOL_${idSuffix}_MISSING`,
    category: 'mutation_tools',
    status: 'warn',
    message: sanitizeFindingText(
      `Mutation engine "${engine}" (stack: ${spec.stack}) tool is not available on trusted PATH.`,
      rootDir
    ),
    remediation: spec.installRemediation,
  };
}

export class MutationToolsHealthCheck {
  public async inspect(options: DoctorOptions): Promise<CategoryReport> {
    const rootDir = options.rootDir || process.cwd();
    const timeout = options.timeout ?? 2000;
    const findings: DiagnosticFinding[] = [];
    for (const target of detectMutationEngineTargets(rootDir)) {
      const probe = probeMutationEngineAvailability(target.engine, rootDir, {
        timeout,
        stackRoot: target.stackRoot,
      });
      if (!probe.available) {
        findings.push(buildMissingMutationToolFinding(target.engine, rootDir));
      }
    }
    return {
      category: 'mutation_tools',
      title: 'Polyglot Mutation Testing Tools',
      status: findings.length > 0 ? 'warn' : 'pass',
      findings,
    };
  }
}

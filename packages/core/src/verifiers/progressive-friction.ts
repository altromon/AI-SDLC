/**
 * AI-SDLC: Progressive Friction & Anti-Bypass Verifier
 */

import { canonicalSort } from '../utils/fs.js';
import { resolveDeterministicDate } from '../utils/time.js';
import { PROTECTED_CODING_RULES_FILES } from '../init/coding-rules-templates.js';
import { collectCodingRulesBypassViolations } from './coding-rules-bypass.js';
import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { parseSafeYamlFrontmatter } from '../pdac/yaml-frontmatter.js';
import {
  ChangeProfile,
  ProgressiveFrictionOptions,
  ProgressiveFrictionResult,
  VALID_CHANGE_PROFILES,
} from '../types/index.js';

export const PROTECTED_BYPASS_PATTERNS: RegExp[] = [
  /^schemas[\\/]/i,
  /^examples[\\/]security[\\/]/i,
  /^specs[\\/]security[\\/]/i,
  /^specs[\\/]privacy[\\/]/i,
  /^packages[\\/]security[\\/]/i,
  /enclaves?[\\/]/i,
  /SEC-ENC-/i,
  /quality-policy\.ya?ml$/i,
  /license-policy\.ya?ml$/i,
  /privacy-policy\.ya?ml$/i,
  /08_security_concept\.md$/i,
  /09_decisions[\\/]/i,
  /migrations?[\\/]/i,
  // Protect pdac-v5-ratchet.json from unauthorized modifications
  /pdac-v5-ratchet\.json$/i,
  /^\.github[\\/]CODEOWNERS$/i,
];

export function parseSpecFrontmatter(specFile: string): Record<string, unknown> | null {
  const rawSpec = fs.readFileSync(specFile, 'utf-8').replace(/^\uFEFF/, '');
  const res = parseSafeYamlFrontmatter(rawSpec, specFile);
  return res.ok && res.data ? res.data : null;
}

export function detectProfileFromChange(changeDir: string): ChangeProfile {
  const specFile = path.join(changeDir, 'spec.md');
  if (!fs.existsSync(changeDir) || !fs.existsSync(specFile)) return 'minor';

  const parsedFm = parseSpecFrontmatter(specFile);
  if (!parsedFm || parsedFm.profile === undefined || parsedFm.profile === null) return 'minor';

  const rawProfile = String(parsedFm.profile).trim();
  if (!rawProfile) return 'minor';
  if ((VALID_CHANGE_PROFILES as readonly string[]).includes(rawProfile)) {
    return rawProfile as ChangeProfile;
  }
  throw new Error(
    `Invalid change profile '${rawProfile}' in '${specFile}'. Expected one of: ${VALID_CHANGE_PROFILES.join(', ')}.`
  );
}

export function isPathProtectedFromPatch(filePath: string): boolean {
  const normalized = path.posix
    .normalize(filePath.replace(/\\/g, '/'))
    .replace(/^\.\//, '')
    .replace(/^\/+/, '');
  if (PROTECTED_BYPASS_PATTERNS.some((pattern) => pattern.test(normalized))) {
    return true;
  }
  const lower = normalized.toLowerCase();
  if (lower.startsWith('templates/coding-rules/')) {
    return true;
  }
  return PROTECTED_CODING_RULES_FILES.some((ruleFile) => {
    const ruleLower = ruleFile.toLowerCase();
    return lower === ruleLower || lower.endsWith(`/${ruleLower}`);
  });
}

function detectCurrentBranch(rootDir: string): string {
  let branch = '';
  if (fs.existsSync(path.join(rootDir, '.git'))) {
    try {
      branch = execFileSync('git', ['branch', '--show-current'], {
        cwd: rootDir,
        encoding: 'utf-8',
        stdio: ['pipe', 'pipe', 'ignore'],
      }).trim().toLowerCase();
    } catch {
      // ignore git failure
    }
  }
  if (!branch && path.resolve(rootDir) === path.resolve(process.cwd())) {
    const ciBranch = (process.env.GITHUB_HEAD_REF || process.env.GITHUB_REF_NAME || process.env.CI_COMMIT_REF_NAME || process.env.BRANCH_NAME || '').toLowerCase();
    branch = ciBranch;
  }
  return branch;
}

function resolveActiveChangeDir(rootDir: string): string | undefined {
  const activeRoot = path.join(rootDir, 'specs', 'changes', 'active');
  if (!fs.existsSync(activeRoot)) return undefined;
  try {
    const dirs = fs
      .readdirSync(activeRoot, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => path.join(activeRoot, d.name))
      .sort((a, b) => canonicalSort(a, b));
    const branch = detectCurrentBranch(rootDir);
    if (branch) {
      const branchMatch = dirs.find((d) => branch.includes(path.basename(d).toLowerCase()));
      if (branchMatch) return branchMatch;
      if (!branch.startsWith('patch')) {
        return undefined;
      }
    }
    return dirs.find((d) => detectProfileFromChange(d) === 'patch') || dirs[0];
  } catch {
    return undefined;
  }
}

function isEphemeralOrIgnored(file: string): boolean {
  const norm = file.replace(/\\/g, '/');
  return (
    norm.startsWith('scratch/') ||
    norm.startsWith('reports/') ||
    norm.startsWith('coverage/') ||
    norm.startsWith('dist/') ||
    norm.startsWith('temp/') ||
    norm.startsWith('tmp/')
  );
}

function detectGitDiffFiles(rootDir: string): string[] {
  if (!fs.existsSync(path.join(rootDir, '.git'))) return [];
  try {
    const tracked = execFileSync('git', ['diff', '--name-only', 'HEAD'], {
      cwd: rootDir,
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'ignore'],
    });
    const untracked = execFileSync('git', ['ls-files', '--others', '--exclude-standard'], {
      cwd: rootDir,
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'ignore'],
    });
    const combined = `${tracked}\n${untracked}`
      .split(/\r?\n/)
      .map((f) => f.trim())
      .filter((f) => Boolean(f) && !isEphemeralOrIgnored(f));
    return Array.from(new Set(combined));
  } catch {
    return [];
  }
}

function resolveChangeDirectory(rootDir: string, options: ProgressiveFrictionOptions): string | undefined {
  if (options.changeDir) return options.changeDir;
  if (options.changeId) {
    const candidates = [
      path.join(rootDir, 'specs', options.changeId),
      path.join(rootDir, 'specs', 'changes', 'active', options.changeId),
      path.join(rootDir, 'examples', 'specs', options.changeId),
      path.join(rootDir, 'specs', 'changes', 'completed', options.changeId),
    ];
    return candidates.find((c) => fs.existsSync(c));
  }
  return resolveActiveChangeDir(rootDir);
}

function collectPatchViolations(rootDir: string, modifiedFiles: string[]): string[] {
  const violations: string[] = [];
  for (const rawFile of modifiedFiles) {
    const relPath = path.isAbsolute(rawFile) ? path.relative(rootDir, rawFile) : rawFile;
    if (isPathProtectedFromPatch(relPath)) {
      violations.push(
        `[ANTI-PATCH-BYPASS] File '${relPath}' is a protected path (security, schemas, architectural decisions, or master policies). Changes with 'patch' profile are strictly prohibited from modifying these paths. Must be reclassified to 'minor' or 'major'.`
      );
    }
  }
  return violations;
}

function buildFrictionHeader(profile: ChangeProfile, success: boolean, fileCount: number): string[] {
  return [
    `# 🛡️ Progressive Friction and Anti-Bypass Verification Report`,
    ``,
    `> **Date:** ${resolveDeterministicDate().toISOString()}`,
    `> **Evaluated Profile:** \`${profile.toUpperCase()}\``,
    `> **Verdict:** ${success ? 'COMPLIANT ✅' : 'BLOCKED ❌'}`,
    ``,
    `---`,
    ``,
    `## 1. Evaluation of Modified Paths (${fileCount} files)`,
    ``,
  ];
}

function generateFrictionReportMarkdown(
  profile: ChangeProfile,
  success: boolean,
  modifiedFiles: string[],
  violations: string[]
): string {
  const header = buildFrictionHeader(profile, success, modifiedFiles.length);
  if (violations.length === 0) {
    return [...header, '✔ No Anti-Patch Bypass guardrail violations detected.'].join('\n');
  }
  const violationLines = violations.map((v) => `- ❌ ${v}`);
  return [...header, '### Detected Violations:', ...violationLines].join('\n');
}

export function verifyProgressiveFriction(
  options: ProgressiveFrictionOptions = {}
): ProgressiveFrictionResult {
  const rootDir = options.rootDir || process.cwd();
  const changeDir = resolveChangeDirectory(rootDir, options);
  const profile: ChangeProfile = changeDir ? detectProfileFromChange(changeDir) : 'minor';

  const modifiedFiles =
    options.diffFiles ||
    options.modifiedFiles ||
    (profile === 'patch' ? detectGitDiffFiles(rootDir) : []);

  const violations = [
    ...(profile === 'patch' ? collectPatchViolations(rootDir, modifiedFiles) : []),
    ...collectCodingRulesBypassViolations(rootDir),
  ];
  const bypassed = violations.length > 0;
  const success = !bypassed;

  return {
    success,
    profile,
    bypassed,
    violations,
    bypassedRules: violations,
    evaluatedFiles: modifiedFiles,
    errors: [],
    reportMarkdown: generateFrictionReportMarkdown(profile, success, modifiedFiles, violations),
  };
}

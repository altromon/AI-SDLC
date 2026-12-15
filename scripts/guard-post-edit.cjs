#!/usr/bin/env node
/**
 * AI-SDLC: Antigravity PostToolUse Skill-Compliance Reminder Hook
 * Reminds agents to run deterministic Gherkin extraction and PDaC recite when SB-*, LC-*,
 * or legacy gherkin specs are edited, and warns if tests/features/*.feature is edited manually.
 * Enforces strict process.cwd() path confinement (SEC-REQ-085-02, PRIV-REQ-085-01).
 */
const fs = require('fs');
const path = require('path');

function readPayloadTarget() {
  try {
    const raw = fs.readFileSync(0, 'utf-8').trim();
    if (!raw) return '';
    const parsed = JSON.parse(raw);
    const input = parsed.tool_input || parsed.input || {};
    return String(input.Path || input.path || input.TargetFile || input.target_file || '');
  } catch {
    return '';
  }
}

function isWithinRoot(root, candidate) {
  const rel = path.relative(root, candidate);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

function resolveConfinedPath(repoRoot, rawTarget) {
  if (!rawTarget || rawTarget.includes('\0')) return null;
  const segments = rawTarget.split(/[\\/]+/);
  if (segments.includes('..')) return null;

  const resolved = path.resolve(repoRoot, rawTarget);
  if (!isWithinRoot(repoRoot, resolved)) return null;

  if (fs.existsSync(resolved)) {
    try {
      const stat = fs.lstatSync(resolved);
      if (stat.isSymbolicLink()) return null;
      const realTarget = fs.realpathSync(resolved);
      if (!isWithinRoot(repoRoot, realTarget)) return null;
      return {
        resolved: realTarget,
        rel: path.relative(repoRoot, realTarget).replace(/\\/g, '/'),
        exists: true,
      };
    } catch {
      return null;
    }
  }

  let ancestor = path.dirname(resolved);
  while (ancestor && ancestor !== path.dirname(ancestor)) {
    if (fs.existsSync(ancestor)) {
      try {
        const realAncestor = fs.realpathSync(ancestor);
        if (realAncestor !== repoRoot && !isWithinRoot(repoRoot, realAncestor)) {
          return null;
        }
      } catch {
        return null;
      }
      break;
    }
    ancestor = path.dirname(ancestor);
  }

  return {
    resolved,
    rel: path.relative(repoRoot, resolved).replace(/\\/g, '/'),
    exists: false,
  };
}

const target = readPayloadTarget();
if (!target) process.exit(0);

let repoRoot;
try {
  repoRoot = fs.realpathSync(process.cwd());
} catch {
  process.exit(0);
}

const confined = resolveConfinedPath(repoRoot, target);
if (!confined) process.exit(0);

const { resolved, rel, exists } = confined;

if (/^tests\/features\/.*\.feature$/i.test(rel)) {
  console.error('[AI-SDLC PostEdit Hook] Warning: tests/features/*.feature should be generated via "npx aisdlc gherkin extract" (skill: aisdlc-bdd-gherkin), not hand-edited.');
} else if (/^(specs|product|security)\/.*\.md$/i.test(rel)) {
  const isSbOrLcByName = /(^|\/)(sb|lc)-.*\.md$/i.test(rel);
  let isSbOrLcByFrontmatter = false;
  let hasLegacyGherkin = false;

  if (exists) {
    try {
      const content = fs.readFileSync(resolved, 'utf-8');
      isSbOrLcByFrontmatter = /^type:\s*(structured-behaviour|domain-lifecycle)\s*$/im.test(content);
      hasLegacyGherkin = content.includes('```gherkin');
    } catch {
      // Ignore read errors
    }
  }

  if (isSbOrLcByName || isSbOrLcByFrontmatter) {
    console.log(`[AI-SDLC PostEdit Hook] PDaC v0.3 spec (${rel}) modified. Run "npx aisdlc gherkin extract", "npx aisdlc pdac recite", and "npx aisdlc check --fix" to keep .feature files, recitations, and SHA-256 digests in sync.`);
  } else if (hasLegacyGherkin) {
    console.log(`[AI-SDLC PostEdit Hook] Spec with Gherkin (${rel}) modified. Run "npx aisdlc gherkin extract" and "npx aisdlc check --fix" to keep .feature files and SHA-256 digests in sync.`);
  }
}
process.exit(0);

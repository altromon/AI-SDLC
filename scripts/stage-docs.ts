#!/usr/bin/env node
/**
 * ==============================================================================
 * AI-SDLC: Zensical Documentation Staging Engine (Single Source of Truth)
 * ==============================================================================
 * Stages canonical Markdown sources (docs/, process/, manuals/, .agent/agents/,
 * architecture/) into `.docs-stage/` without duplicating source files in git.
 * Rewrites out-of-tree relative links to GitHub URLs and generates index pages
 * for Agents and Architecture Components.
 *
 * Usage:
 *   npx tsx scripts/stage-docs.ts
 *   pnpm run docs:stage
 * ==============================================================================
 */

import * as fs from 'fs';
import * as path from 'path';

const REPO_BASE_URL = 'https://github.com/altromon/AI-SDLC';
const STAGE_DIR_NAME = '.docs-stage';

interface SourceMapping {
  sourceRel: string;
  targetRel: string;
  onlyMarkdown: boolean;
}

const SOURCE_MAPPINGS: SourceMapping[] = [
  { sourceRel: 'docs', targetRel: '', onlyMarkdown: false },
  { sourceRel: 'process', targetRel: 'process', onlyMarkdown: true },
  { sourceRel: 'manuals', targetRel: 'manuals', onlyMarkdown: true },
  { sourceRel: '.agent/agents', targetRel: 'agents', onlyMarkdown: true },
  { sourceRel: 'architecture', targetRel: 'architecture', onlyMarkdown: true },
];

interface PageMeta {
  fileName: string;
  title: string;
  description: string;
}

function ensureDir(dirPath: string): void {
  fs.mkdirSync(dirPath, { recursive: true });
}

function copyTree(
  srcDir: string,
  destDir: string,
  onlyMarkdown: boolean,
  copiedFiles: Map<string, string>,
  rootDir: string,
  stageRoot: string,
): void {
  if (!fs.existsSync(srcDir)) return;
  ensureDir(destDir);

  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);

    if (entry.isDirectory()) {
      copyTree(srcPath, destPath, onlyMarkdown, copiedFiles, rootDir, stageRoot);
    } else if (!onlyMarkdown || entry.name.endsWith('.md')) {
      fs.copyFileSync(srcPath, destPath);
      const stageRel = path.relative(stageRoot, destPath).replace(/\\/g, '/');
      const repoRel = path.relative(rootDir, srcPath).replace(/\\/g, '/');
      copiedFiles.set(stageRel, repoRel);
    }
  }
}

function extractFrontmatterField(content: string, key: string): string {
  const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fmMatch) return '';
  const lineMatch = fmMatch[1].match(new RegExp(`^${key}:\\s*(.+)$`, 'm'));
  if (!lineMatch) return '';
  return lineMatch[1].trim().replace(/^["']|["']$/g, '');
}

function extractPageMeta(filePath: string): PageMeta {
  const content = fs.readFileSync(filePath, 'utf-8');
  const fileName = path.basename(filePath);
  const fmTitle = extractFrontmatterField(content, 'title') || extractFrontmatterField(content, 'name');
  const fmDesc = extractFrontmatterField(content, 'description');
  const h1Match = content.match(/^#\s+(.+)$/m);
  const title = fmTitle || (h1Match ? h1Match[1].trim() : fileName.replace(/\.md$/, ''));
  return { fileName, title, description: fmDesc };
}

function generateDirectoryIndex(
  dirPath: string,
  heading: string,
  intro: string,
): void {
  if (!fs.existsSync(dirPath)) return;
  const files = fs
    .readdirSync(dirPath)
    .filter((f) => f.endsWith('.md') && f !== 'index.md')
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  const rows = files.map((file) => {
    const meta = extractPageMeta(path.join(dirPath, file));
    const desc = meta.description ? ` — ${meta.description}` : '';
    return `- [**${meta.title}**](${meta.fileName})${desc}`;
  });

  const md = `# ${heading}\n\n${intro}\n\n${rows.join('\n')}\n`;
  fs.writeFileSync(path.join(dirPath, 'index.md'), md, 'utf-8');
}

function resolveGitHubUrl(rootDir: string, repoFileRel: string, rawTarget: string): string | null {
  const [linkPath, hash] = rawTarget.split('#');
  if (!linkPath) return null;

  const resolvedFromSource = path.resolve(rootDir, path.dirname(repoFileRel), linkPath);
  const resolvedFromRoot = path.resolve(rootDir, linkPath);
  const candidate = fs.existsSync(resolvedFromSource)
    ? resolvedFromSource
    : fs.existsSync(resolvedFromRoot)
      ? resolvedFromRoot
      : null;

  if (!candidate || !candidate.startsWith(rootDir)) return null;

  const relFromRoot = path.relative(rootDir, candidate).replace(/\\/g, '/');
  const kind = fs.statSync(candidate).isDirectory() ? 'tree' : 'blob';
  const suffix = hash ? `#${hash}` : '';
  return `${REPO_BASE_URL}/${kind}/main/${relFromRoot}${suffix}`;
}

function rewriteLinksInFile(
  stageFilePath: string,
  stageRoot: string,
  rootDir: string,
  repoFileRel: string,
): number {
  const content = fs.readFileSync(stageFilePath, 'utf-8');
  let rewrittenCount = 0;

  const updated = content.replace(
    /(\[[^\]]+\]\()([^)\s]+)(\))/g,
    (full, prefix: string, target: string, suffix: string) => {
      if (/^(https?:|mailto:|#|data:)/i.test(target)) return full;
      if (target.startsWith('../') && repoFileRel.startsWith('docs/')) return full;

      const [linkPath] = target.split('#');
      if (!linkPath) return full;

      const localTarget = path.resolve(path.dirname(stageFilePath), linkPath);
      if (localTarget.startsWith(stageRoot) && fs.existsSync(localTarget)) {
        return full;
      }

      const ghUrl = resolveGitHubUrl(rootDir, repoFileRel, target);
      if (!ghUrl) return full;

      rewrittenCount++;
      return `${prefix}${ghUrl}${suffix}`;
    },
  );

  if (rewrittenCount > 0) {
    fs.writeFileSync(stageFilePath, updated, 'utf-8');
  }
  return rewrittenCount;
}

export function stageDocs(rootDir: string): { fileCount: number; rewrittenLinks: number } {
  const stageRoot = path.join(rootDir, STAGE_DIR_NAME);
  fs.rmSync(stageRoot, { recursive: true, force: true });
  ensureDir(stageRoot);

  const copiedFiles = new Map<string, string>();
  for (const mapping of SOURCE_MAPPINGS) {
    const src = path.join(rootDir, mapping.sourceRel);
    const dest = path.join(stageRoot, mapping.targetRel);
    copyTree(src, dest, mapping.onlyMarkdown, copiedFiles, rootDir, stageRoot);
  }

  generateDirectoryIndex(
    path.join(stageRoot, 'agents'),
    'Agents Reference',
    'AI-SDLC orchestrates 10 specialized AI agents, each operating in an isolated context window with explicit deliverables and handoff contracts.',
  );

  generateDirectoryIndex(
    path.join(stageRoot, 'architecture', 'components'),
    'Architecture Components',
    'Modular arc42 / NAF v4 component specifications governing the AI-SDLC framework.',
  );

  let rewrittenLinks = 0;
  for (const [stageRel, repoRel] of copiedFiles.entries()) {
    if (!stageRel.endsWith('.md')) continue;
    const stagePath = path.join(stageRoot, stageRel);
    rewrittenLinks += rewriteLinksInFile(stagePath, stageRoot, rootDir, repoRel);
  }

  return { fileCount: copiedFiles.size, rewrittenLinks };
}

function main(): void {
  const rootDir = process.cwd();
  const { fileCount, rewrittenLinks } = stageDocs(rootDir);
  console.log(`[docs:stage] Staged ${fileCount} files into ${STAGE_DIR_NAME}/ (rewrote ${rewrittenLinks} out-of-tree links).`);
}

if (process.argv[1] && process.argv[1].includes('stage-docs')) {
  main();
}

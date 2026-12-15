import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { parseSafeYamlFrontmatter } from '../../packages/core/src/index.js';

export const ROOT_DIR = path.resolve(__dirname, '../..');

export const README_PATHS = [
  'README.md',
  'packages/core/README.md',
  'packages/cli/README.md',
  'packages/mcp/README.md',
  'process/README.md',
] as const;

export const PROCESS_GUIDE_PATHS = [
  'process/09_agent_protocols.md',
  'process/10_quality_management_and_release_gates.md',
  'process/11_git_branching_and_lifecycle.md',
] as const;

export const VERSION_MANIFEST_PATHS = [
  'package.json',
  'packages/core/package.json',
  'packages/cli/package.json',
  'packages/mcp/package.json',
  '.aisdlc.json',
] as const;

export const CANONICAL_58_CODES: readonly string[] = [
  'AISDLC001', 'AISDLC002', 'AISDLC003', 'AISDLC004',
  'AISDLC005', 'AISDLC006', 'AISDLC007', 'AISDLC008',
  'PRODUCT001', 'PRODUCT002', 'PRODUCT003', 'PRODUCT004',
  'PRODUCT005', 'PRODUCT006', 'PRODUCT007', 'PRODUCT008',
  'PRODUCT009', 'PRODUCT010', 'PRODUCT011', 'PRODUCT012',
  'PRODUCT013', 'PRODUCT014', 'PRODUCT020', 'PRODUCT021',
  'PRODUCT022', 'PRODUCT023', 'PRODUCT024', 'PRODUCT025',
  'PRODUCT026', 'PRODUCT027', 'PRODUCT028', 'PRODUCT029',
  'PRODUCT033', 'PRODUCT034', 'PRODUCT042', 'PRODUCT050',
  'PRODUCT051', 'PRODUCT052', 'PRODUCT060', 'PRODUCT061',
  'PRODUCT062', 'PRODUCT063', 'PRODUCT064', 'PRODUCT065',
  'PRODUCT066', 'PRODUCT067', 'PRODUCT080', 'PRODUCT081',
  'PRODUCT101', 'PRODUCT103', 'PRODUCT104', 'PRODUCT105',
  'PRODUCT106', 'PRODUCT107', 'PRODUCT108', 'PRODUCT111',
  'PRODUCT112', 'PRODUCT113',
];

function walkTsFiles(dir: string, acc: string[] = []): string[] {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkTsFiles(full, acc);
    } else if (entry.name.endsWith('.ts')) {
      acc.push(full);
    }
  }
  return acc;
}

export function extractImplementedDiagnosticCodes(rootDir: string = ROOT_DIR): string[] {
  const coreSrc = path.join(rootDir, 'packages', 'core', 'src');
  const codes = new Set<string>();
  const re = /\b(?:PRODUCT\d{3}|AISDLC\d{3})\b/g;
  for (const file of walkTsFiles(coreSrc)) {
    const content = fs.readFileSync(file, 'utf-8');
    let match: RegExpExecArray | null;
    while ((match = re.exec(content)) !== null) {
      codes.add(match[0]);
    }
  }
  return Array.from(codes).sort();
}

export function findMissingDiagnosticCodes(manualContent: string, codes: readonly string[]): string[] {
  return codes.filter((code) => !new RegExp(`\\b${code}\\b`).test(manualContent));
}

export function parseMarkdownFrontmatter(filePath: string): { fm: Record<string, unknown>; body: string } {
  const raw = fs.readFileSync(filePath, 'utf-8').replace(/^\uFEFF/, '');
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) {
    throw new Error(`Missing YAML frontmatter in ${filePath}`);
  }
  const parsed = parseSafeYamlFrontmatter(raw);
  const fm = parsed.data && typeof parsed.data === 'object' ? (parsed.data as Record<string, unknown>) : {};
  return { fm, body: raw.slice(match[0].length).trim() };
}

export function validateManualAgainstSchema(
  fm: Record<string, unknown>,
  schemaAbsPath: string
): string[] {
  const schema = JSON.parse(fs.readFileSync(schemaAbsPath, 'utf-8')) as {
    required?: string[];
  };
  const missing: string[] = [];
  for (const key of schema.required ?? []) {
    if (fm[key] === undefined || fm[key] === null || fm[key] === '') {
      missing.push(key);
    }
  }
  return missing;
}

export function findVersionDriftManifests(rootDir: string): string[] {
  const drifted: string[] = [];
  for (const rel of VERSION_MANIFEST_PATHS) {
    const abs = path.join(rootDir, rel);
    if (!fs.existsSync(abs)) {
      drifted.push(`${rel} (missing)`);
      continue;
    }
    const parsed = JSON.parse(fs.readFileSync(abs, 'utf-8')) as { version?: unknown };
    if (!/^6\.\d+\.\d+$/.test(String(parsed.version ?? ''))) {
      drifted.push(`${rel} (version=${String(parsed.version)})`);
    }
  }
  const changesetDir = path.join(rootDir, '.changeset');
  if (fs.existsSync(changesetDir)) {
    for (const file of fs.readdirSync(changesetDir)) {
      if (!file.endsWith('.md') || file.toLowerCase() === 'readme.md') continue;
      const content = fs.readFileSync(path.join(changesetDir, file), 'utf-8');
      if (/['"]@aisdlc\/[^'"]+['"]\s*:\s*major/i.test(content) || /\b7\.0\.0\b/.test(content)) {
        drifted.push(`.changeset/${file} (major/7.0.0 bump)`);
      }
    }
  }
  return drifted;
}

export interface FailGuardWorkspaceOptions {
  missingManuals?: boolean;
  omitUc?: boolean;
  omitCmp?: boolean;
  omitCode?: string;
  bumpManifestTo?: string;
}

export function createFailGuardWorkspace(
  prefix: string,
  opts: FailGuardWorkspaceOptions = {}
): string {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));

  fs.mkdirSync(path.join(tmpDir, 'specs', 'product'), { recursive: true });
  fs.mkdirSync(path.join(tmpDir, 'specs', 'architecture'), { recursive: true });

  fs.writeFileSync(
    path.join(tmpDir, 'specs', 'product', 'jrn-001.md'),
    '---\nid: JRN-001\ntype: journey\ntitle: Sample Journey\nstatus: active\n---\n# JRN-001\n',
    'utf-8'
  );
  fs.writeFileSync(
    path.join(tmpDir, 'specs', 'product', 'uc-001.md'),
    '---\nid: UC-001\ntype: use-case\ntitle: Sample UC\nstatus: active\n---\n# UC-001\n',
    'utf-8'
  );
  fs.writeFileSync(
    path.join(tmpDir, 'specs', 'architecture', 'cmp-001.md'),
    '---\nid: CMP-001\ntype: component\ntitle: Sample Component\nstatus: active\n---\n# CMP-001\n',
    'utf-8'
  );

  if (!opts.missingManuals) {
    fs.mkdirSync(path.join(tmpDir, 'manuals'), { recursive: true });
    const ucList = opts.omitUc ? '[]' : '\n  - UC-001';
    const cmpList = opts.omitCmp ? '[]' : '\n  - CMP-001';
    const codesLine = CANONICAL_58_CODES.filter((c) => c !== opts.omitCode).join(', ');

    fs.writeFileSync(
      path.join(tmpDir, 'manuals', 'man-user-aisdlc.md'),
      [
        '---',
        'id: MAN-USER-AISDLC',
        'type: user-manual',
        'title: "User Manual"',
        'status: active',
        'version: "1.0.0"',
        'schema-version: "1.0"',
        'applies-to-version: "v6.0.0"',
        'target-audience: [human-engineer]',
        'allowed-roles: [human-engineer]',
        'journeys-covered:',
        '  - JRN-001',
        `use-cases-covered: ${ucList}`,
        '---',
        `# User Manual\nDiagnostic codes: ${codesLine}\n`,
      ].join('\n'),
      'utf-8'
    );

    fs.writeFileSync(
      path.join(tmpDir, 'manuals', 'man-prod-aisdlc.md'),
      [
        '---',
        'id: MAN-PROD-AISDLC',
        'type: production-manual',
        'title: "Production Manual"',
        'status: active',
        'version: "1.0.0"',
        'schema-version: "1.0"',
        'applies-to-version: "v6.0.0"',
        'target-audience: [devops-engineer]',
        `components-covered: ${cmpList}`,
        'enclaves-involved: []',
        '---',
        '# Production Manual\n',
      ].join('\n'),
      'utf-8'
    );
  }

  for (const rel of VERSION_MANIFEST_PATHS) {
    const abs = path.join(tmpDir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    const ver = rel === 'package.json' && opts.bumpManifestTo ? opts.bumpManifestTo : '6.0.0';
    fs.writeFileSync(abs, JSON.stringify({ name: 'test-pkg', version: ver }, null, 2), 'utf-8');
  }

  return tmpDir;
}

export function cleanupWorkspace(dir: string | null | undefined): void {
  if (dir && fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

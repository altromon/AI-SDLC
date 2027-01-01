import fs from 'node:fs';
import path from 'node:path';

interface PackageMeta {
  name: string;
  version: string;
  description?: string;
}

const ROOT_DIR = process.cwd();
const SITE_DIR = path.join(ROOT_DIR, 'site');
const PORTAL_URL = 'https://altromon.github.io/AI-SDLC';
const REPO_URL = 'https://github.com/altromon/AI-SDLC';

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

function readTextIfExists(filePath: string): string {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8').trim() : '';
}

function buildLlmsTxt(rootPkg: PackageMeta, packages: PackageMeta[], today: string): string {
  const pkgLines = packages
    .map((pkg) => `- [${pkg.name}](https://www.npmjs.com/package/${pkg.name}) (v${pkg.version}): ${pkg.description ?? ''}`)
    .join('\n');

  return `# AI-SDLC (v${rootPkg.version})

> ${rootPkg.description ?? 'Deterministic, spec-driven development and governance framework for AI-assisted engineering.'}

- **Version:** ${rootPkg.version}
- **Updated:** ${today}
- **Canonical Portal:** ${PORTAL_URL}/
- **Documentation Site (Zensical):** ${PORTAL_URL}/docs/
- **Full Documentation (Markdown):** ${PORTAL_URL}/llms-full.txt
- **Interactive Dashboard:** ${PORTAL_URL}/dashboard.html
- **Source Repository:** ${REPO_URL}
- **Releases:** ${REPO_URL}/releases

## Active Packages

${pkgLines}

## Core Documentation

- [Main Overview (README)](${REPO_URL}/blob/main/README.md): Vision, 7 Pillars, PDaC v0.3 (UC -> TERM -> LC -> SB), 13 closed arc42/NAF v4 schemas, CLI, 35 MCP tools, and 16 Quality Gates (including Gate 15 Architecture Verification & Component Boundaries and Gate 16 Polyglot AST Anti-Vacuous Test Quality).
- [Process Index](${REPO_URL}/blob/main/process/README.md): Normative specifications (00 Principles through 11 Git Branching & Lifecycle).
- [Architecture Specification (arc42 + NAF v4)](${REPO_URL}/blob/main/process/05_architecture_arc42_nafv4.md): 13 closed arc42 schemas, mandatory \`verification[]\`, executable \`CMP-*\` \`architecture-boundaries\`, and Gate 15.
- [Agent Protocols](${REPO_URL}/blob/main/process/09_agent_protocols.md): 10 specialist agent roles, clean context isolation, 5-IDE parity, and handoff rules.
- [Quality Management & Release Gates](${REPO_URL}/blob/main/process/10_quality_management_and_release_gates.md): All 16 deterministic verification gates (including Gate 16 Polyglot AST Anti-Vacuous Test Quality).
- [ADR-098 (v6 to v7 Migration Guide)](${REPO_URL}/blob/main/specs/architecture/ADR-098-ARCHITECTURE-VERIFICATION-GATE-AND-STRICT-ARC42-SCHEMAS.md): Dedicated Gate 15, strict v7 arc42 closed schemas, B6-R2 evidence contract, and manual v6->v7 migration steps.
- [@aisdlc/core README](${REPO_URL}/blob/main/packages/core/README.md): Core domain verification (\`verifyArchitectureCoverage\`, \`verifyTestQuality\`), compliance, and reporting engine.
- [@aisdlc/cli README](${REPO_URL}/blob/main/packages/cli/README.md): CLI commands (\`aisdlc check\`, \`aisdlc verify architecture\`, \`aisdlc verify test-quality\`, \`aisdlc verify all\`, \`aisdlc context pack\`).
- [@aisdlc/mcp README](${REPO_URL}/blob/main/packages/mcp/README.md): Native MCP server (35 tools including \`verify_architecture\` and \`verify_test_quality\`, 6 resources).
`;
}

function buildLlmsFullTxt(rootPkg: PackageMeta, today: string): string {
  const sections: Array<{ title: string; file: string }> = [
    { title: 'Root README', file: 'README.md' },
    { title: 'Process Index', file: 'process/README.md' },
    { title: '@aisdlc/core', file: 'packages/core/README.md' },
    { title: '@aisdlc/cli', file: 'packages/cli/README.md' },
    { title: '@aisdlc/mcp', file: 'packages/mcp/README.md' },
  ];

  const header = [
    `# AI-SDLC v${rootPkg.version} — Consolidated Documentation`,
    '',
    `Canonical Portal: ${PORTAL_URL}/`,
    `Documentation Site: ${PORTAL_URL}/docs/`,
    `Repository: ${REPO_URL}`,
    `Generated: ${today}`,
    '',
    '---',
  ].join('\n');

  const body = sections
    .map(({ title, file }) => {
      const content = readTextIfExists(path.join(ROOT_DIR, file));
      if (!content) {
        return '';
      }
      return `\n<!-- SOURCE: ${file} (${title}) -->\n\n${content}\n`;
    })
    .filter(Boolean)
    .join('\n---\n');

  return `${header}\n${body}`;
}

function buildSitemapXml(today: string): string {
  const urls = [
    { loc: `${PORTAL_URL}/`, priority: '1.0', changefreq: 'weekly' },
    { loc: `${PORTAL_URL}/docs/`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${PORTAL_URL}/dashboard.html`, priority: '0.8', changefreq: 'weekly' },
    { loc: `${PORTAL_URL}/llms.txt`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${PORTAL_URL}/llms-full.txt`, priority: '0.8', changefreq: 'weekly' },
  ];

  const entries = urls
    .map(
      (entry) => `  <url>
    <loc>${entry.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

function syncIndexHtmlVersion(version: string): void {
  const indexPath = path.join(SITE_DIR, 'index.html');
  if (!fs.existsSync(indexPath)) {
    return;
  }
  const html = fs.readFileSync(indexPath, 'utf8');
  const updated = html.replace(
    /("softwareVersion"\s*:\s*")[^"]*(")/,
    `$1${version}$2`
  );
  if (updated !== html) {
    fs.writeFileSync(indexPath, updated, 'utf8');
  }
}

function main(): void {
  if (!fs.existsSync(SITE_DIR)) {
    fs.mkdirSync(SITE_DIR, { recursive: true });
  }

  const rootPkg = readJson<PackageMeta>(path.join(ROOT_DIR, 'package.json'));
  const pkgDirs = ['core', 'cli', 'mcp'];
  const packages = pkgDirs
    .map((dir) => path.join(ROOT_DIR, 'packages', dir, 'package.json'))
    .filter((p) => fs.existsSync(p))
    .map((p) => readJson<PackageMeta>(p));

  const effectiveVersion = packages[0]?.version ?? rootPkg.version;
  const effectiveRootPkg: PackageMeta = { ...rootPkg, version: effectiveVersion };
  const today = new Date().toISOString().slice(0, 10);

  fs.writeFileSync(path.join(SITE_DIR, 'llms.txt'), buildLlmsTxt(effectiveRootPkg, packages, today), 'utf8');
  fs.writeFileSync(path.join(SITE_DIR, 'llms-full.txt'), buildLlmsFullTxt(effectiveRootPkg, today), 'utf8');
  fs.writeFileSync(path.join(SITE_DIR, 'sitemap.xml'), buildSitemapXml(today), 'utf8');
  syncIndexHtmlVersion(effectiveVersion);

  console.log(`Generated site/llms.txt, site/llms-full.txt, site/sitemap.xml, and synced site/index.html for v${effectiveVersion} (${today}).`);
}

main();

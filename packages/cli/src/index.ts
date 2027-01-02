/**
 * @aisdlc/cli
 * Command Line Interface for AI-SDLC Quality Gates and Governance
 */

import { Command } from 'commander';
import pc from 'picocolors';
import { formatAisdlcVersionOutput } from '@aisdlc/core';
import { runCheck } from './commands/check.js';
import { runGherkinExtract, runGherkinScaffold } from './commands/gherkin.js';
import {
  runGitCheckout,
  runGitDetectAuthor,
  runGitHookInstall,
  runGitPlan,
  runGitValidate,
} from './commands/git.js';
import { promptForAgents, promptForArchitecture, promptForCi, runInit } from './commands/init.js';
import { runKpiPr, runKpiRelease } from './commands/kpi.js';
import { runPrSync } from './commands/pr.js';
import { runMcpServer } from './commands/mcp.js';
import { runReportCompliance, runReportDashboard, runReportQuality } from './commands/report.js';
import { runReviewSubmit } from './commands/review.js';
import { runInspect } from './commands/inspect.js';
import { runSearch } from './commands/search.js';
import { runGraphIndex, runGraphQuery } from './commands/graph.js';
import { runContextPack } from './commands/context.js';
import { runPdacRecite } from './commands/pdac.js';
import { parseDoctorTimeout, runDoctor } from './commands/doctor.js';
import { runMigrate } from './commands/migrate.js';
import { runChangeNew, runSddDeposit, runSddIntegrate, runSddVerify } from './commands/sdd.js';
import {
  isJsonOutput,
  runVerifyAllAsync,
  runVerifyArchitecture,
  runVerifyTestQuality,
  runVerifyDuplicates,
  runVerifyFriction,
  runVerifyGherkin,
  runVerifyGovernance,
  runVerifyLicensesAsync,
  runVerifyMutation,
  runVerifyPdac,
  runVerifyPrivacy,
  runVerifyQuality,
  runVerifySastAsync,
  runVerifySchemas,
  runVerifySecrets,
  runVerifySecurityAsync,
  runVerifySkills,
  runVerifyTesting,
  runVerifyTraceability,
} from './commands/verify.js';

const program = new Command();

program
  .name('aisdlc')
  .description('AI-SDLC: Spec-Driven Development, Governance & Quality Gates for AI & Humans')
  .version(formatAisdlcVersionOutput());

// --- doctor command ---
program
  .command('doctor')
  .description('Comprehensive environment, toolchain, git-hooks, and security health diagnostics')
  .option('-r, --root <path>', 'Project root directory')
  .option('--fix', 'Automatically repair broken or missing git hooks with backup')
  .option('--json', 'Emit diagnostics report in structured JSON format')
  .option('--strict', 'Fail with non-zero exit code on warnings as well as critical failures')
  .option('--offline', 'Skip remote external network probes (e.g. for air-gapped environments)')
  .option('--timeout <ms>', 'Maximum timeout in milliseconds for subprocess execution', parseDoctorTimeout)
  .action(async (opts) => {
    const exitCode = await runDoctor({
      rootDir: opts.root,
      fix: opts.fix,
      json: opts.json,
      strict: opts.strict,
      offline: opts.offline,
      timeout: opts.timeout,
    });
    process.exit(exitCode);
  });

// --- check command (unified pre-flight with auto-fix) ---
program
  .command('check')
  .description('Unified pre-flight command: validates Quality Gates with optional non-destructive auto-fix')
  .option('--fix', 'Automatically synchronize Gherkin scenarios (.feature) and cryptographic digests of PDaC citations')
  .option('-r, --root <path>', 'Project root directory')
  .option('--vuln', 'Scan for known vulnerabilities (CVE/GHSA) in dependencies')
  .option('--json', 'Emit verification results in structured JSON format')
  .option('-F, --format <format>', 'Output format: text or json')
  .action((opts) => {
    const passed = runCheck({
      fix: opts.fix,
      root: opts.root,
      vuln: opts.vuln,
      json: opts.json,
      format: opts.format,
    });
    process.exit(passed ? 0 : 1);
  });

// --- verify command suite ---
const verifyCommand = program
  .command('verify')
  .description('Run deterministic verifiers for quality, traceability, governance, and licenses');

verifyCommand
  .command('all', { isDefault: true })
  .description('Run the full quality and governance suite (Quality Gate + RTM + Tasks + Tests + Licenses + PDaC + Schemas + Duplicates + Security + Privacy)')
  .option('-r, --root <path>', 'Project root directory')
  .option('-p, --policy <path>', 'Path to quality-policy.yaml')
  .option('-C, --max-cyclomatic <number>', 'Maximum Cyclomatic Complexity threshold')
  .option('-K, --max-cognitive <number>', 'Maximum Cognitive Complexity threshold')
  .option('-M, --min-maintainability <number>', 'Minimum Maintainability threshold (0-100)')
  .option('-L, --max-lines <number>', 'Maximum lines per function threshold')
  .option('-m, --mode <mode>', 'Enforcement mode: STRICT or PERMISSIVE')
  .option('--no-vuln', 'Disable dependency vulnerability scanning')
  .option('--skip-external-linters', 'Skip external polyglot linters and compilers')
  .option('--no-install-prompt', 'Do not prompt to install missing external tools')
  .option('--with-mutation', 'Force evaluation of Mutation Testing Gate (AISDLC007)')
  .option('--json', 'Emit verification results in structured JSON format')
  .option('-F, --format <format>', 'Output format: text or json')
  .action(async (opts) => {
    const passed = await runVerifyAllAsync({
      root: opts.root,
      policy: opts.policy,
      maxCyclomatic: opts.maxCyclomatic,
      maxCognitive: opts.maxCognitive,
      minMaintainability: opts.minMaintainability,
      maxLines: opts.maxLines,
      enforceMode: opts.mode,
      json: opts.json,
      format: opts.format,
      updateBaseline: opts.updateBaseline,
      baseline: opts.baseline,
      ratchet: opts.ratchet,
      skipExternalLinters: opts.skipExternalLinters,
      noInstallPrompt: opts.installPrompt === false,
      withMutation: opts.withMutation,
    });
    process.exit(passed ? 0 : 1);
  });

verifyCommand
  .command('mutation')
  .description('Blocking Mutation Testing Gate (AISDLC007) with Polyglot Engines and CI Ratchet')
  .option('-r, --root <path>', 'Project root directory')
  .option('-p, --policy <path>', 'Path to quality-policy.yaml')
  .option('--baseline <path>', 'Path to quality-baseline.json')
  .option('--report <path>', 'Path to pre-generated mutation report')
  .option('-e, --engine <engine>', 'Mutation engine override: stryker-js|stryker-net|pitest|mutmut|cargo-mutants|gremlins')
  .option('-c, --config <path>', 'Path to Stryker config file (default: stryker.config.mjs)')
  .option('--mutate <glob>', 'Comma-separated relative file globs to mutate')
  .option('--incremental', 'Run Stryker in incremental mode')
  .option('--update-baseline', 'Update mutation score baseline in quality-baseline.json')
  .option('--ratchet', 'Enforce mutation score ratchet against baseline')
  .option('--no-ratchet', 'Disable mutation score ratchet enforcement')
  .option('--run', 'Force running mutation engine even when --report is specified')
  .option('--json', 'Emit verification results in structured JSON format')
  .option('-F, --format <format>', 'Output format: text or json')
  .action((opts) => {
    const passed = runVerifyMutation({
      root: opts.root,
      policy: opts.policy,
      baseline: opts.baseline,
      report: opts.report,
      engine: opts.engine,
      config: opts.config,
      mutate: opts.mutate,
      incremental: opts.incremental,
      updateBaseline: opts.updateBaseline,
      ratchet: opts.ratchet,
      run: opts.run,
      json: opts.json,
      format: opts.format,
    });
    process.exit(passed ? 0 : 1);
  });

verifyCommand
  .command('quality')
  .description('Quality Release Gate (Cyclomatic Complexity <= 10, Maintainability >= 50)')
  .option('-r, --root <path>', 'Project root directory')
  .option('-p, --policy <path>', 'Path to quality-policy.yaml')
  .option('-C, --max-cyclomatic <number>', 'Maximum Cyclomatic Complexity threshold')
  .option('-K, --max-cognitive <number>', 'Maximum Cognitive Complexity threshold')
  .option('-M, --min-maintainability <number>', 'Minimum Maintainability threshold (0-100)')
  .option('-L, --max-lines <number>', 'Maximum lines per function threshold')
  .option('-m, --mode <mode>', 'Enforcement mode: STRICT or PERMISSIVE')
  .option('--json', 'Emit verification results in structured JSON format')
  .option('-F, --format <format>', 'Output format: text or json')
  .option('--update-baseline', 'Update quality baseline snapshot with current violations')
  .option('--baseline <path>', 'Path to quality baseline JSON file')
  .option('--ratchet', 'Enforce ratchet mode against baseline')
  .option('--files <paths...>', 'Analyze only the specified workspace-confined source files')
  .action((opts) => {
    const passed = runVerifyQuality({
      root: opts.root,
      policy: opts.policy,
      maxCyclomatic: opts.maxCyclomatic,
      maxCognitive: opts.maxCognitive,
      minMaintainability: opts.minMaintainability,
      maxLines: opts.maxLines,
      enforceMode: opts.mode,
      json: opts.json,
      format: opts.format,
      updateBaseline: opts.updateBaseline,
      baseline: opts.baseline,
      ratchet: opts.ratchet,
      files: opts.files,
    });
    process.exit(passed ? 0 : 1);
  });

verifyCommand
  .command('traceability')
  .description('Audit the 360° Requirements Traceability Matrix (Product -> Architecture -> Testing)')
  .option('-r, --root <path>', 'Project root directory')
  .option('--json', 'Emit verification results in structured JSON format')
  .option('-F, --format <format>', 'Output format: text or json')
  .action((opts) => {
    const passed = runVerifyTraceability({ root: opts.root, json: opts.json, format: opts.format });
    process.exit(passed ? 0 : 1);
  });

verifyCommand
  .command('architecture')
  .description('Audit Architecture Verification Coverage & Component Boundaries (Gate 15)')
  .option('-r, --root <path>', 'Project root directory')
  .option('--json', 'Emit verification results in structured JSON format')
  .option('-F, --format <format>', 'Output format: text or json')
  .option('--silent', 'Suppress standard output')
  .action((opts) => {
    const passed = runVerifyArchitecture({ root: opts.root, json: opts.json, format: opts.format, silent: opts.silent });
    process.exit(passed ? 0 : 1);
  });

verifyCommand
  .command('test-quality')
  .description('Audit anti-vacuous test quality across TS/JS, Python, Go, Rust, C# and Java tests (Gate 16)')
  .option('-r, --root <path>', 'Project root directory')
  .option('--json', 'Emit verification results in structured JSON format')
  .option('-F, --format <format>', 'Output format: text or json')
  .option('--silent', 'Suppress standard output')
  .action((opts) => {
    const passed = runVerifyTestQuality({ root: opts.root, json: opts.json, format: opts.format, silent: opts.silent });
    process.exit(passed ? 0 : 1);
  });

verifyCommand
  .command('governance')
  .description('Audit task governance and human autonomy modes (AUTONOMOUS, HUMAN_REVIEW_PLAN, etc.)')
  .option('-r, --root <path>', 'Project root directory')
  .option('--json', 'Emit verification results in structured JSON format')
  .option('-F, --format <format>', 'Output format: text or json')
  .action((opts) => {
    const passed = runVerifyGovernance({ root: opts.root, json: opts.json, format: opts.format });
    process.exit(passed ? 0 : 1);
  });

verifyCommand
  .command('testing')
  .description('Audit that 100% of requirements and tasks have verifiable tests')
  .option('-r, --root <path>', 'Project root directory')
  .option('--json', 'Emit verification results in structured JSON format')
  .option('-F, --format <format>', 'Output format: text or json')
  .action((opts) => {
    const passed = runVerifyTesting({ root: opts.root, json: opts.json, format: opts.format });
    process.exit(passed ? 0 : 1);
  });

verifyCommand
  .command('gherkin')
  .description('Verify BDD synchronization between Markdown Gherkin blocks and .feature files')
  .option('-r, --root <path>', 'Project root directory')
  .option('--features-only', 'Verify only Markdown-to-.feature synchronization without checking tests/steps/')
  .option('--json', 'Emit verification results in structured JSON format')
  .option('-F, --format <format>', 'Output format: text or json')
  .action((opts) => {
    const passed = runVerifyGherkin({
      root: opts.root,
      featuresOnly: opts.featuresOnly,
      json: opts.json,
      format: opts.format,
    });
    process.exit(passed ? 0 : 1);
  });

verifyCommand
  .command('licenses')
  .description('Verify OSS license compliance against license-policy.yaml (dynamic SCA and SBOM)')
  .option('-r, --root <path>', 'Project root directory')
  .option('-p, --policy <path>', 'Path to license-policy.yaml')
  .option('-m, --manifest <path>', 'Path to license-manifest.yaml')
  .option('--no-dynamic', 'Disable dynamic scanning and require static manifest file')
  .option('--sbom [path]', 'Generate CycloneDX 1.5 JSON standard SBOM file')
  .option('--sbom-input <path>', 'Ingest an existing CycloneDX 1.x or SPDX 2.x SBOM JSON file to fill license gaps')
  .option('--notices [path]', 'Generate THIRD_PARTY_NOTICES.md legal notices and attributions file')
  .option('--tool <tool>', 'SCA tool: native, trivy, syft', 'native')
  .option('--depth <depth>', 'Analysis depth: direct or transitive', 'transitive')
  .option('--vuln', 'Scan for known vulnerabilities (CVE/GHSA) in dependencies')
  .option('--no-vuln', 'Disable dependency vulnerability scanning')
  .option('--non-interactive', 'Run in non-interactive mode without tool install prompts')
  .option('--no-install-prompt', 'Disable interactive tool install prompt')
  .option('--ci', 'Run in non-interactive CI mode')
  .option('--json', 'Emit verification results in structured JSON format')
  .option('-F, --format <format>', 'Output format: text or json')
  .action(async (opts) => {
    const passed = await runVerifyLicensesAsync({
      root: opts.root,
      policy: opts.policy,
      manifest: opts.manifest,
      dynamic: opts.dynamic,
      tool: opts.tool,
      depth: opts.depth,
      sbom: opts.sbom,
      sbomInput: opts.sbomInput,
      notices: opts.notices,
      vuln: opts.vuln,
      nonInteractive: opts.nonInteractive,
      noInstallPrompt: opts.installPrompt === false,
      ci: opts.ci,
      json: opts.json,
      format: opts.format,
    });
    process.exit(passed ? 0 : 1);
  });

verifyCommand
  .command('pdac')
  .description('Verify PDaC graph and evaluate cryptographic drift of SHA-256 citations')
  .option('-r, --root <path>', 'Project root directory')
  .option('--json', 'Emit verification results in structured JSON format')
  .option('-F, --format <format>', 'Output format: text or json')
  .action((opts) => {
    const passed = runVerifyPdac({ root: opts.root, json: opts.json, format: opts.format });
    process.exit(passed ? 0 : 1);
  });

verifyCommand
  .command('schemas')
  .description('Verify Markdown artifacts compliance against canonical JSON schemas (Draft 2020-12)')
  .option('-r, --root <path>', 'Project root directory')
  .option('-p, --path <path>', 'Target file or directory path')
  .option('--json', 'Emit verification results in structured JSON format')
  .option('-F, --format <format>', 'Output format: text or json')
  .action((opts) => {
    const passed = runVerifySchemas({ root: opts.root, path: opts.path, json: opts.json, format: opts.format });
    process.exit(passed ? 0 : 1);
  });

verifyCommand
  .command('duplicates')
  .description('Audit duplicate requirements, ID collisions, lexical redundancy, and BDD overlaps')
  .option('-r, --root <path>', 'Project root directory')
  .option('-s, --similarity <number>', 'Lexical similarity threshold for titles (0.0 to 1.0)', '0.85')
  .option('--json', 'Emit verification results in structured JSON format')
  .option('-F, --format <format>', 'Output format: text or json')
  .action((opts) => {
    const passed = runVerifyDuplicates({ root: opts.root, similarity: opts.similarity, json: opts.json, format: opts.format });
    process.exit(passed ? 0 : 1);
  });

verifyCommand
  .command('security')
  .description('Unified security verification: deterministic secrets detection (Gitleaks) and shift-left SAST')
  .option('-r, --root <path>', 'Project root directory')
  .option('-d, --diff', 'Scan only lines added in the current branch git diff')
  .option('-b, --base <branch>', 'Base branch for git diff calculation (default: origin/main or HEAD)')
  .option('-g, --gitleaks', 'Delegate or contrast with native Gitleaks binary if available')
  .option('-s, --semgrep', 'Delegate to Semgrep CLI if installed')
  .option('-e, --entropy <number>', 'Minimum Shannon entropy threshold (0.0 to 8.0)', '4.3')
  .option('-m, --min-severity <level>', 'Minimum severity for SAST failure: CRITICAL, HIGH, MEDIUM', 'HIGH')
  .option('--json', 'Emit verification results in structured JSON format')
  .option('-F, --format <format>', 'Output format: text, json, or sarif')
  .option('-o, --output <path>', 'Output SARIF report file path (default: reports/security.sarif)')
  .action(async (opts) => {
    const passed = await runVerifySecurityAsync({
      root: opts.root,
      diff: opts.diff,
      base: opts.base,
      gitleaks: opts.gitleaks,
      semgrep: opts.semgrep,
      entropy: opts.entropy,
      minSeverity: opts.minSeverity,
      json: opts.json,
      format: opts.format,
      output: opts.output,
    });
    process.exit(passed ? 0 : 4);
  });

verifyCommand
  .command('secrets')
  .description('Verify absence of exposed credentials, API keys, and certificates (Gitleaks Gate)')
  .option('-r, --root <path>', 'Project root directory')
  .option('-d, --diff', 'Scan only lines added in the current branch git diff')
  .option('-b, --base <branch>', 'Base branch for git diff calculation (default: origin/main or HEAD)')
  .option('-g, --gitleaks', 'Delegate or contrast with native Gitleaks binary if available')
  .option('-e, --entropy <number>', 'Minimum Shannon entropy threshold (0.0 to 8.0)', '4.3')
  .option('--json', 'Emit verification results in structured JSON format')
  .option('-F, --format <format>', 'Output format: text, json, or sarif')
  .option('-o, --output <path>', 'Output file path (e.g. reports/secrets.sarif)')
  .action((opts) => {
    const passed = runVerifySecrets({
      root: opts.root,
      diff: opts.diff,
      base: opts.base,
      gitleaks: opts.gitleaks,
      entropy: opts.entropy,
      json: opts.json,
      format: opts.format,
      output: opts.output,
    });
    process.exit(passed ? 0 : 4);
  });

verifyCommand
  .command('sast')
  .description('Shift-left static application security testing (SAST) for critical patterns (SQLi, exec, SSRF)')
  .option('-r, --root <path>', 'Project root directory')
  .option('-s, --semgrep', 'Delegate to Semgrep CLI if installed')
  .option('-m, --min-severity <level>', 'Minimum severity for failure: CRITICAL, HIGH, MEDIUM', 'HIGH')
  .option('--sarif <paths...>', 'Ingest external OASIS SARIF v2.1.0 report(s) for deterministic SAST evaluation')
  .option('--orchestrate', 'Auto-detect project ecosystems and orchestrate native SAST CLIs via SARIF')
  .option('--non-interactive', 'Run in non-interactive mode without tool install prompts')
  .option('--no-install-prompt', 'Disable interactive tool install prompt')
  .option('--ci', 'Run in non-interactive CI mode')
  .option('--json', 'Emit verification results in structured JSON format')
  .option('-F, --format <format>', 'Output format: text, json, or sarif')
  .option('-o, --output <path>', 'Output file path (e.g. reports/sast.sarif)')
  .action(async (opts) => {
    const passed = await runVerifySastAsync({
      root: opts.root,
      semgrep: opts.semgrep,
      minSeverity: opts.minSeverity,
      sarif: opts.sarif,
      orchestrate: opts.orchestrate,
      nonInteractive: opts.nonInteractive,
      noInstallPrompt: opts.installPrompt === false,
      ci: opts.ci,
      json: opts.json,
      format: opts.format,
      output: opts.output,
    });
    process.exit(passed ? 0 : 1);
  });

verifyCommand
  .command('privacy')
  .description('Verify Data Protection & Privacy-by-Design against privacy-policy.yaml (GDPR ROPA, PII-SAST, retention/erasure)')
  .option('-r, --root <path>', 'Project root directory')
  .option('-p, --policy <path>', 'Path to privacy-policy.yaml')
  .option('--ropa-report [path]', 'Generate GDPR Art. 30 ROPA_INVENTORY.md report')
  .option('--report [path]', 'Generate PRIVACY_SCAN_REPORT.md report')
  .option('-m, --min-severity <level>', 'Minimum severity for failure: CRITICAL, HIGH, MEDIUM, LOW', 'HIGH')
  .option('--json', 'Emit verification results in structured JSON format')
  .option('-F, --format <format>', 'Output format: text or json')
  .action((opts) => {
    const passed = runVerifyPrivacy({
      root: opts.root,
      policy: opts.policy,
      ropaReport: opts.ropaReport,
      report: opts.report,
      minSeverity: opts.minSeverity,
      json: opts.json,
      format: opts.format,
    });
    process.exit(passed ? 0 : 5);
  });

verifyCommand
  .command('friction [change]')
  .description('Verify progressive friction and Anti-Bypass guardrails for quick patches')
  .option('-r, --root <path>', 'Project root directory')
  .option('--json', 'Emit verification results in structured JSON format')
  .option('-F, --format <format>', 'Output format: text or json')
  .action((change, opts) => {
    const passed = runVerifyFriction({ root: opts.root, change, json: opts.json, format: opts.format });
    process.exit(passed ? 0 : 1);
  });

verifyCommand
  .command('skills')
  .description('Verify SKILL.md frontmatter, relative ./references/*.md links, and optional MCP execution evidence')
  .option('-r, --root <path>', 'Project root directory')
  .option('-s, --skill <id>', 'Optional skill ID to audit execution evidence in reports/mcp-audit.jsonl')
  .option('--json', 'Emit verification results in structured JSON format')
  .option('-F, --format <format>', 'Output format: text or json')
  .action((opts) => {
    const passed = runVerifySkills({ root: opts.root, skill: opts.skill, json: opts.json, format: opts.format });
    process.exit(passed ? 0 : 1);
  });

// --- report command suite ---
const reportCommand = program
  .command('report')
  .description('Generate formal metric reports in Markdown format');

reportCommand
  .command('quality')
  .description('Generate formal polyglot code quality report (reports/QUALITY_REPORT.md)')
  .option('-r, --root <path>', 'Project root directory')
  .option('-p, --policy <path>', 'Path to quality-policy.yaml')
  .option('-C, --max-cyclomatic <number>', 'Maximum Cyclomatic Complexity threshold')
  .option('-K, --max-cognitive <number>', 'Maximum Cognitive Complexity threshold')
  .option('-M, --min-maintainability <number>', 'Minimum Maintainability threshold (0-100)')
  .option('-L, --max-lines <number>', 'Maximum lines per function threshold')
  .option('-m, --mode <mode>', 'Enforcement mode: STRICT or PERMISSIVE')
  .action((opts) => {
    const passed = runReportQuality({
      root: opts.root,
      policy: opts.policy,
      maxCyclomatic: opts.maxCyclomatic,
      maxCognitive: opts.maxCognitive,
      minMaintainability: opts.minMaintainability,
      maxLines: opts.maxLines,
      enforceMode: opts.mode,
    });
    process.exit(passed ? 0 : 1);
  });

reportCommand
  .command('dashboard')
  .description('Generate interactive web dashboard and PDaC / RTM graph visualizer (reports/dashboard.html)')
  .option('-r, --root <path>', 'Project root directory')
  .option('-o, --output <path>', 'Output HTML file path (default: reports/dashboard.html)')
  .option('-t, --title <title>', 'Web dashboard title')
  .option('--open', 'Open dashboard in default browser')
  .action((opts) => {
    const passed = runReportDashboard({
      root: opts.root,
      output: opts.output,
      title: opts.title,
      open: opts.open,
    });
    process.exit(passed ? 0 : 1);
  });

reportCommand
  .command('compliance')
  .description('Generate Regulatory Compliance Evidence Bundle (EU AI Act, ISO 42001, NIST SSDF)')
  .option('-r, --root <path>', 'Project root directory')
  .option('-o, --output <path>', 'Output JSON file path (default: reports/audit-evidence-bundle.json)')
  .option('--offline', 'Offline execution: prohibit external network calls')
  .option('--strict', 'Strict mode: fail closed if any of 12 Quality Gates is missing or stale')
  .option('--keyless', 'Enable keyless OIDC attestation claims')
  .option('--dry-run', 'Dry run without writing to disk')
  .action((opts) => {
    const passed = runReportCompliance({
      root: opts.root,
      output: opts.output,
      offline: opts.offline,
      strict: opts.strict,
      keyless: opts.keyless,
      dryRun: opts.dryRun,
    });
    process.exit(passed ? 0 : 1);
  });


// --- gherkin command suite ---
const gherkinCommand = program
  .command('gherkin')
  .description('BDD / Gherkin synchronization and extraction tools');

gherkinCommand
  .command('extract')
  .description('Extract ```gherkin``` blocks from Markdown specifications into .feature files')
  .option('-r, --root <path>', 'Project root directory')
  .option('-p, --path <path>', 'Target Markdown file or directory')
  .option('-a, --all', 'Process all specifications and requirements')
  .option('--json', 'Structured JSON format output')
  .option('-F, --format <format>', 'Output format: text or json')
  .action((opts) => {
    const passed = runGherkinExtract({
      root: opts.root,
      path: opts.path,
      all: opts.all,
      json: opts.json,
      format: opts.format,
    });
    process.exit(passed ? 0 : 1);
  });

gherkinCommand
  .command('scaffold <feature-file>')
  .description('Scaffold failing RED BDD step definitions across target languages (ts, py, go, rs, cs)')
  .option('--lang <langs...>', 'Target language(s): ts, py, go, rs, cs (comma-separated or multiple; auto-inferred if omitted)')
  .option('-o, --output <path>', 'Explicit output file path for generated step definitions')
  .option('--install', 'Automatically install missing native BDD generator')
  .option('--fallback', 'Use deterministic RED fallback template if native generator is missing')
  .option('-r, --root <path>', 'Project root directory')
  .option('--json', 'Structured JSON format output')
  .option('-F, --format <format>', 'Output format: text or json')
  .action(async (featureFile, opts) => {
    const passed = await runGherkinScaffold(featureFile, {
      root: opts.root,
      lang: opts.lang,
      output: opts.output,
      install: opts.install,
      fallback: opts.fallback,
      json: opts.json,
      format: opts.format,
    });
    process.exit(passed ? 0 : 1);
  });

// --- git command suite ---
const gitCommand = program
  .command('git')
  .description('Tools for the 4-tier hierarchical Git branch model');

gitCommand
  .command('validate <branch>')
  .description('Validate naming and hierarchy of a Git branch (Tier 1 to 4)')
  .action((branch) => {
    const passed = runGitValidate(branch);
    process.exit(passed ? 0 : 1);
  });

gitCommand
  .command('plan')
  .description('Plan 4-tier Git branch hierarchy for a version and feature')
  .option('-r, --release <version>', 'Release version (e.g. v1.1.0)', 'v1.1.0')
  .option('-f, --feature <feature>', 'Feature identifier (e.g. CHG-001-telemetry)', 'CHG-001-telemetry')
  .option('-t, --tasks <tasks>', 'Comma-separated tasks list (e.g. TSK-001,TSK-002)', 'TSK-001,TSK-002')
  .action((opts) => {
    runGitPlan({ version: opts.release, feature: opts.feature, tasks: opts.tasks });
    process.exit(0);
  });

gitCommand
  .command('checkout <task>')
  .description('Navigate and automatically create 4-tier cascading branches for a task')
  .option('-r, --root <path>', 'Project root directory')
  .action((task, opts) => {
    const passed = runGitCheckout(task, { root: opts.root });
    process.exit(passed ? 0 : 1);
  });

const gitHookCommand = gitCommand
  .command('hook')
  .description('AI-SDLC automated Git Hooks management and installation');

gitHookCommand
  .command('install')
  .description('Install prepare-commit-msg hook for automatic commit trailer injection')
  .option('-r, --root <path>', 'Project root directory')
  .action((opts) => {
    const passed = runGitHookInstall({ root: opts.root });
    process.exit(passed ? 0 : 1);
  });

gitCommand
  .command('detect-author')
  .description('Universally detect IDE-independently whether the author is human or an agent')
  .option('--json', 'Structured JSON format output')
  .option('-r, --root <path>', 'Project root directory')
  .action((opts) => {
    const passed = runGitDetectAuthor({ root: opts.root, json: opts.json });
    process.exit(passed ? 0 : 1);
  });

// --- kpi command suite ---
const kpiCommand = program
  .command('kpi')
  .description('Metrics, telemetry, and KPI aggregation tools (PR and Release)');

kpiCommand
  .command('pr')
  .description('Calculate and generate aggregated Markdown KPI table for a Pull Request')
  .option('-b, --base <branch>', 'Comparison base branch', 'main')
  .option('-h, --head <branch>', 'Source branch or HEAD', 'HEAD')
  .option('-u, --update-file <path>', 'File where to inject the KPI block (e.g. .github/PULL_REQUEST_TEMPLATE.md)')
  .option('--json', 'Print output in structured JSON format')
  .option('-r, --root <path>', 'Project root directory')
  .action((opts) => {
    const passed = runKpiPr({
      base: opts.base,
      head: opts.head,
      updateFile: opts.updateFile,
      json: opts.json,
      root: opts.root,
    });
    process.exit(passed ? 0 : 1);
  });

kpiCommand
  .command('release')
  .description('Consolidate release KPIs, DIR by model/human, and rework costs')
  .requiredOption('--release <branch>', 'Release branch to audit (e.g. release/v1.1.0)')
  .option('-b, --base <branch>', 'Stable base branch (e.g. main)', 'main')
  .option('-o, --output <dir>', 'Output directory for reports (default: reports/releases/)')
  .option('--json', 'Print output in structured JSON format')
  .option('-r, --root <path>', 'Project root directory')
  .action((opts) => {
    const passed = runKpiRelease({
      release: opts.release,
      base: opts.base,
      output: opts.output,
      json: opts.json,
      root: opts.root,
    });
    process.exit(passed ? 0 : 1);
  });

// --- change command suite ---
const changeCommand = program
  .command('change')
  .description('SDD change lifecycle and scaffolding management');

changeCommand
  .command('new <name>')
  .description('Create complete scaffolding for a new SDD change (proposal, spec, design, tasks, handoff.yaml)')
  .option('-r, --root <path>', 'Project root directory')
  .option('--from <ids...>', 'Identifier or list of identifiers to cite (UC-*, FR-*, etc.)')
  .option('--id <changeId>', 'Explicit change identifier (e.g. chg-002-my-change)')
  .option('-p, --profile <profile>', 'Change risk profile: patch, minor, or major', 'minor')
  .option('-f, --framework <framework>', 'SDD framework: openspec or speckit', 'openspec')
  .option('-a, --author <author>', 'Author name or developer agent')
  .option('--json', 'Structured JSON format output')
  .option('-F, --format <format>', 'Output format: text or json')
  .action((name, opts) => {
    const passed = runChangeNew({
      root: opts.root,
      name,
      from: opts.from,
      id: opts.id,
      profile: opts.profile,
      framework: opts.framework,
      author: opts.author,
      json: opts.json,
      format: opts.format,
    });
    process.exit(passed ? 0 : 1);
  });

// --- sdd command suite ---
const sddCommand = program
  .command('sdd')
  .description('Tools for integration with SDD ecosystems (OpenSpec and Spec Kit)');

sddCommand
  .command('new <name>')
  .description('Alias of `aisdlc change new`: create complete scaffolding for a new SDD change')
  .option('-r, --root <path>', 'Project root directory')
  .option('--from <ids...>', 'Identifier or list of identifiers to cite (UC-*, FR-*, etc.)')
  .option('--id <changeId>', 'Explicit change identifier (e.g. chg-002-my-change)')
  .option('-p, --profile <profile>', 'Change risk profile: patch, minor, or major', 'minor')
  .option('-f, --framework <framework>', 'SDD framework: openspec or speckit', 'openspec')
  .option('-a, --author <author>', 'Author name or developer agent')
  .option('--json', 'Structured JSON format output')
  .option('-F, --format <format>', 'Output format: text or json')
  .action((name, opts) => {
    const passed = runChangeNew({
      root: opts.root,
      name,
      from: opts.from,
      id: opts.id,
      profile: opts.profile,
      framework: opts.framework,
      author: opts.author,
      json: opts.json,
      format: opts.format,
    });
    process.exit(passed ? 0 : 1);
  });

sddCommand
  .command('deposit')
  .description('Deposit a product subgraph as a sidecar companion file (handoff.yaml)')
  .requiredOption('-c, --change <id>', 'Change identifier (e.g. chg-001-telemetry)')
  .option('-f, --framework <framework>', 'SDD framework: openspec or speckit', 'openspec')
  .option('-r, --root <path>', 'Project root directory')
  .option('-t, --title <title>', 'PDaC handoff title')
  .option('--requirements <reqs>', 'Comma-separated list of requirement IDs')
  .option('--use-cases <ucs>', 'Comma-separated list of use case IDs')
  .option('--json', 'Structured JSON format output')
  .option('-F, --format <format>', 'Output format: text or json')
  .action((opts) => {
    const passed = runSddDeposit({
      root: opts.root,
      change: opts.change,
      framework: opts.framework,
      title: opts.title,
      requirements: opts.requirements,
      useCases: opts.useCases,
      json: opts.json,
      format: opts.format,
    });
    process.exit(passed ? 0 : 1);
  });

sddCommand
  .command('verify')
  .description('Validate compliance of handoff.yaml sidecar files (HOF-*) in changes')
  .option('-r, --root <path>', 'Project root directory')
  .option('-f, --framework <framework>', 'SDD framework: openspec or speckit')
  .option('--json', 'Structured JSON format output')
  .option('-F, --format <format>', 'Output format: text or json')
  .action((opts) => {
    const passed = runSddVerify({
      root: opts.root,
      framework: opts.framework,
      json: opts.json,
      format: opts.format,
    });
    process.exit(passed ? 0 : 1);
  });

sddCommand
  .command('integrate')
  .description('Integrate and synchronize implemented SDD changes into canonical specification (product, requirements, and architecture)')
  .option('-c, --change <id>', 'Change identifier (e.g. chg-001-telemetry)')
  .option('--all', 'Integrate all completed SDD changes into canonical specifications')
  .option('--auto', 'Automatically detect active change to integrate based on branch, PR, or diff')
  .option('--head-ref <ref>', 'Source branch for automatic resolution')
  .option('--pr-title <title>', 'Pull Request title for automatic resolution')
  .option('--pr-body <body>', 'Pull Request body for automatic resolution')
  .option('-r, --root <path>', 'Project root directory')
  .option('-a, --author <author>', 'Name of author or agent performing integration')
  .option('--no-archive', 'Do not archive change to specs/changes/completed after integration')
  .option('--json', 'Structured JSON format output')
  .option('-F, --format <format>', 'Output format: text or json')
  .action((opts) => {
    const passed = runSddIntegrate({
      root: opts.root,
      change: opts.change,
      all: opts.all,
      auto: opts.auto,
      headRef: opts.headRef,
      prTitle: opts.prTitle,
      prBody: opts.prBody,
      author: opts.author,
      autoArchive: opts.archive !== false,
      json: opts.json,
      format: opts.format,
    });
    process.exit(passed ? 0 : 1);
  });

// --- inspect command ---
program
  .command('inspect <element>')
  .description('Inspect an element (FR, UC, CMP, task, or source file) to display technical summary and relationships')
  .option('-r, --root <path>', 'Project root directory')
  .option('--json', 'Structured JSON format output')
  .option('-F, --format <format>', 'Output format: text or json')
  .action(async (element, opts) => {
    const passed = await runInspect(element, {
      root: opts.root,
      json: opts.json,
      format: opts.format,
    });
    process.exit(passed ? 0 : 1);
  });

// --- search command ---
program
  .command('search <query>')
  .description('Semantic search across specifications (UC-*, FR-*, SEC-REQ-*, PRIV-REQ-*, BR-*, CMP-*, ADR-*) using TF-IDF, stemming, N-grams, and Gherkin steps')
  .option('-r, --root <path>', 'Project root directory')
  .option('-l, --limit <number>', 'Maximum number of top matches to return', '5')
  .option('-m, --min-score <number>', 'Minimum semantic similarity score (0.0 to 1.0)', '0.12')
  .option('-t, --type <types...>', 'Filter by artifact type or ID prefix (e.g. requirement, use-case, FR-, UC-)')
  .option('--json', 'Structured JSON format output')
  .option('-F, --format <format>', 'Output format: text or json')
  .action((query, opts) => {
    const passed = runSearch(query, {
      root: opts.root,
      limit: opts.limit,
      minScore: opts.minScore,
      type: opts.type,
      json: opts.json,
      format: opts.format,
    });
    process.exit(passed ? 0 : 1);
  });

// --- init command ---
program
  .command('init [directory]')
  .description('Initialize a new repository with AI-SDLC guidelines, schemas, and policies')
  .option('-d, --dry-run', 'Simulate file and directory creation without writing to disk')
  .option('-f, --force', 'Force overwrite existing agent, rule, and policy configurations with canonical templates')
  .option('--ci <provider>', 'CI/CD provider for pipeline generation (github, gitlab, azure, bitbucket)')
  .option('--agents [targets]', 'AI agent environments to configure (all, cursor, claude, antigravity, copilot, mcp, or comma-separated combination)')
  .option('--arch, --architecture <granularity>', 'Architecture templates granularity level (minimal, full, complete, none)')
  .option('-s, --stack <stacks>', 'Technology stacks to deploy coding rules for (dotnet, typescript, javascript, angular, java, kotlin, rust, go, c, cpp, all, none)')
  .option('--json', 'Structured JSON format output')
  .option('-F, --format <format>', 'Output format: text or json')
  .action(async (directory, opts) => {
    let agents = opts.agents;
    let arch = opts.architecture || opts.arch;
    let ci = opts.ci;
    const isJson = isJsonOutput({ json: opts.json, format: opts.format });
    if (ci === undefined && process.stdin.isTTY && !opts.dryRun && !isJson) {
      ci = await promptForCi();
    }
    if (arch === undefined && process.stdin.isTTY && !opts.dryRun && !isJson) {
      arch = await promptForArchitecture();
    }
    if (agents === undefined && process.stdin.isTTY && !opts.dryRun && !isJson) {
      agents = await promptForAgents();
    }
    const passed = runInit(directory, {
      dryRun: opts.dryRun,
      force: opts.force,
      ci,
      agents,
      architecture: arch,
      stack: opts.stack,
      json: opts.json,
      format: opts.format,
    });
    process.exit(passed ? 0 : 1);
  });

// --- sync command (alias for refreshing agent configurations) ---
program
  .command('sync [directory]')
  .description('Synchronize and refresh AI agent configurations, skills, and rules from canonical templates')
  .option('-d, --dry-run', 'Simulate file updates without writing to disk')
  .option('--agents [targets]', 'AI agent environments to configure (all, cursor, claude, antigravity, copilot, mcp, or comma-separated combination)')
  .option('--json', 'Structured JSON format output')
  .option('-F, --format <format>', 'Output format: text or json')
  .action((directory, opts) => {
    const passed = runInit(directory, {
      dryRun: opts.dryRun,
      force: true,
      agents: opts.agents || 'all',
      ci: 'none',
      architecture: 'none',
      stack: 'none',
      json: opts.json,
      format: opts.format,
    });
    process.exit(passed ? 0 : 1);
  });

// --- mcp command ---
program
  .command('mcp')
  .description('Start native AI-SDLC Model Context Protocol (MCP) server (stdio)')
  .option('-r, --root <path>', 'Project root directory')
  .option('--role <role>', 'Role context for MCP server authorization')
  .action(async (opts) => {
    await runMcpServer({ root: opts.root, role: opts.role });
  });

// --- review commands (reviewer write channel) ---
const reviewCmd = program
  .command('review')
  .description('Review commands: sanitized write channel for reviewer roles (agent-code-reviewer, etc.)');

reviewCmd
  .command('submit')
  .description('Persist a formal review report for an active change')
  .requiredOption('-c, --change <id>', 'Active change identifier (e.g. chg-054-foo)')
  .requiredOption('--reviewer <role>', 'Reviewer role (e.g. agent-code-reviewer, agent-security-auditor)')
  .requiredOption('--verdict <verdict>', 'Review verdict (COMPLIANT, SUGGESTIONS, BLOCKING)')
  .requiredOption('--body <body>', 'Review findings and content in markdown')
  .option('-r, --root <path>', 'Project root directory')
  .option('--silent', 'Suppress console output')
  .option('--json', 'Output report details as JSON')
  .action((opts) => {
    const ok = runReviewSubmit({
      root: opts.root,
      change: opts.change,
      reviewer: opts.reviewer,
      verdict: opts.verdict,
      body: opts.body,
      silent: opts.silent,
      json: opts.json,
    });
    if (!ok) process.exit(1);
  });

// --- migrate command (sync schemas, templates, and policies) ---
program
  .command('migrate')
  .description('Synchronize schemas, templates, and policies with upstream canonical versions')
  .option('-r, --root <path>', 'Repository root directory')
  .option('--dry-run', 'Preview changes without mutating filesystem')
  .option('--no-backup', 'Disable pre-migration backup')
  .option('-f, --force', 'Overwrite local customizations with canonical versions')
  .option('--allow-policy-downgrade', 'Permit relaxing stricter quality or security thresholds')
  .option('--json', 'Output migration report as JSON')
  .option('-v, --verbose', 'Enable verbose logging')
  .action(async (opts) => {
    const exitCode = await runMigrate({
      root: opts.root,
      dryRun: opts.dryRun,
      backup: opts.backup,
      force: opts.force,
      allowPolicyDowngrade: opts.allowPolicyDowngrade,
      json: opts.json,
      verbose: opts.verbose,
    });
    process.exit(exitCode);
  });

// --- graph & context commands ---
const graphCmd = program.command('graph').description('Code graph repository map commands');
graphCmd
  .command('index')
  .description('Incrementally index repository source files into .aisdlc/cache/code-graph.json')
  .option('-r, --root <path>', 'Repository root directory')
  .option('--json', 'Output result as deterministic JSON')
  .action(async (opts) => {
    const code = await runGraphIndex({ root: opts.root, json: opts.json });
    process.exit(code);
  });
graphCmd
  .command('query <target>')
  .description('Query bounded k-hop code graph around a file path or symbol')
  .option('-r, --root <path>', 'Repository root directory')
  .option('-d, --depth <number>', 'Traversal depth (0..5)', (v) => Number.parseInt(v, 10))
  .option('--json', 'Output result as deterministic JSON')
  .action(async (target: string, opts) => {
    const code = await runGraphQuery(target, { root: opts.root, depth: opts.depth, json: opts.json });
    process.exit(code);
  });

const contextCmd = program.command('context').description('Task context packer commands');
contextCmd
  .command('pack <taskId>')
  .description('Pack minimal cited specification summaries and k-hop code subgraph for a TSK-*')
  .option('-r, --root <path>', 'Repository root directory')
  .option('-d, --depth <number>', 'Traversal depth (0..5)', (v) => Number.parseInt(v, 10))
  .option('--json', 'Output result as deterministic JSON')
  .action(async (taskId: string, opts) => {
    const code = await runContextPack(taskId, { root: opts.root, depth: opts.depth, json: opts.json });
    process.exit(code);
  });

const pdacCmd = program.command('pdac').description('Product Definition as Code (PDaC) commands');
pdacCmd
  .command('recite [target]')
  .description('Explicitly recalculate PDaC citation digests on non-protected branches')
  .option('-r, --root <path>', 'Repository root directory')
  .option('--dry-run', 'Preview digest updates without modifying files')
  .option('--json', 'Output result as deterministic JSON')
  .action((target: string | undefined, opts) => {
    const code = runPdacRecite(target, { root: opts.root, dryRun: opts.dryRun, json: opts.json });
    process.exit(code);
  });

const prCmd = program.command('pr').description('Living Pull Request lifecycle tracker and resumption commands');
prCmd
  .command('sync')
  .description('Render or idempotently synchronize the AI-SDLC PR lifecycle tracker block from on-disk SDD state')
  .option('-c, --change <id>', 'Active change directory or CHG-* ID')
  .option('--phase <phase>', 'Current lifecycle phase (step-0|step-1|step-2|checkpoint-1|step-4|step-5|checkpoint-2|step-6)')
  .option('--task <taskId>', 'Active task ID override (TSK-* or NONE)')
  .option('--checkpoint1 <status>', 'Checkpoint 1 status (pending|passed|blocked)')
  .option('--checkpoint2 <status>', 'Checkpoint 2 status (pending|passed|blocked)')
  .option('--next-role <role>', 'Next recommended specialist role')
  .option('--branch <branch>', 'Working branch override')
  .option('--stdin', 'Read existing PR body from stdin and emit merged PR body to stdout')
  .option('-u, --update-file <path>', 'Workspace PR body or template file to update in-place')
  .option('-f, --file <path>', 'Alias for --update-file')
  .option('--json', 'Output structured JSON (PrLifecycleSyncResult)')
  .option('-r, --root <path>', 'Project root directory')
  .action((opts) => {
    const ok = runPrSync({
      change: opts.change,
      phase: opts.phase,
      task: opts.task,
      checkpoint1: opts.checkpoint1,
      checkpoint2: opts.checkpoint2,
      nextRole: opts.nextRole,
      branch: opts.branch,
      stdin: opts.stdin,
      updateFile: opts.updateFile,
      file: opts.file,
      json: opts.json,
      root: opts.root,
    });
    process.exit(ok ? 0 : 1);
  });

// Handle unknown commands gracefully
program.on('command:*', () => {
  console.error(pc.red(`\n[ERROR] Unrecognized command: ${program.args.join(' ')}`));
  console.log(pc.yellow('Run `aisdlc --help` to see available commands.\n'));
  process.exit(1);
});

program.parse(process.argv);



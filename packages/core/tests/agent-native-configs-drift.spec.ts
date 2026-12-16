/**
 * Cites: FR-026-AGENT-NATIVE-CONFIGS-001
 */
import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';

describe('Agent Native Configs & Anti-Drift Governance Suite', () => {
  // Monorepo root is 2 levels up from packages/core
  const rootDir = path.resolve(__dirname, '../../..');

  const configFiles = {
    copilot: path.join(rootDir, '.github/copilot-instructions.md'),
    cursorCore: path.join(rootDir, '.cursor/rules/ai-sdlc-core.mdc'),
    cursorProduct: path.join(rootDir, '.cursor/rules/ai-sdlc-product.mdc'),
    cursorQuality: path.join(rootDir, '.cursor/rules/ai-sdlc-quality.mdc'),
    cursorTesting: path.join(rootDir, '.cursor/rules/ai-sdlc-testing.mdc'),
    claude: path.join(rootDir, 'CLAUDE.md'),
    antigravity: path.join(rootDir, '.agent/rules/ai-sdlc.md'),
    antigravitySpecs: path.join(rootDir, '.agent/rules/ai-sdlc-specs.md'),
    antigravityCode: path.join(rootDir, '.agent/rules/ai-sdlc-code.md'),
    antigravityTesting: path.join(rootDir, '.agent/rules/ai-sdlc-testing.md'),
  };

  const canonicalProtocolPath = path.join(rootDir, 'process/09_agent_protocols.md');

  it('verifies that the canonical protocol process/09_agent_protocols.md exists and contains the 5 commandments', () => {
    expect(fs.existsSync(canonicalProtocolPath)).toBe(true);
    const content = fs.readFileSync(canonicalProtocolPath, 'utf-8');
    expect(content).toMatch(/The 5 Unbreakable Commandments of Agents|Los 5 Mandamientos Inquebrantables de los Agentes/);
    expect(content).toMatch(/FORBIDDEN TO AUTO-APPROVE|PROHIBIDO AUTO-APROBAR/);
    expect(content).toMatch(/FORBIDDEN TO INVENT DECISIONS|PROHIBIDO INVENTAR DECISIONES/);
    expect(content).toMatch(/FORBIDDEN TO INTRODUCE DEPENDENCIES|PROHIBIDO INTRODUCIR DEPENDENCIAS/);
    expect(content).toMatch(/FORBIDDEN TO IGNORE CYBERSECURITY|PROHIBIDO IGNORAR LA CIBERSEGURIDAD/);
    expect(content).toMatch(/CRYPTOGRAPHIC CITATION|CITACIÓN CRIPTOGRÁFICA/);
  });

  it('verifies that all native agent configuration files exist and are non-empty', () => {
    for (const [key, filePath] of Object.entries(configFiles)) {
      expect(fs.existsSync(filePath), `Config file ${key} (${filePath}) must exist`).toBe(true);
      const stat = fs.statSync(filePath);
      expect(stat.size, `Config file ${key} must not be empty`).toBeGreaterThan(100);
    }
  });

  it('verifies that all configuration files reference process/09_agent_protocols.md canonically', () => {
    for (const [key, filePath] of Object.entries(configFiles)) {
      const content = fs.readFileSync(filePath, 'utf-8');
      expect(
        content.includes('process/09_agent_protocols.md'),
        `File ${key} must canonically reference process/09_agent_protocols.md`
      ).toBe(true);
    }
  });

  it('verifies that core agent config files maintain the 5 unbreakable commandments without drift', () => {
    const coreConfigs = [
      configFiles.copilot,
      configFiles.cursorCore,
      configFiles.claude,
      configFiles.antigravity,
    ];

    for (const filePath of coreConfigs) {
      const content = fs.readFileSync(filePath, 'utf-8');
      expect(content).toMatch(/AUTO-APROBAR|AUTO-FUSIONAR|AUTO-APPROVE|AUTO-MERGE/);
      expect(content).toMatch(/INVENTAR DECISIONES|open-questions/);
      expect(content).toMatch(/INTRODUCIR DEPENDENCIAS|license-policy\.yaml/);
      expect(content).toMatch(/CIBERSEGURIDAD|SECURITY-BY-DEFAULT/);
      expect(content).toMatch(/CITACI[ÓO]N CRIPTOGR[ÁA]FICA|SHA-256/);
    }
  });

  it('verifies that general configurations document the Git 4-tier branch hierarchy', () => {
    const tieredConfigs = [
      configFiles.copilot,
      configFiles.cursorCore,
      configFiles.claude,
      configFiles.antigravity,
    ];

    for (const filePath of tieredConfigs) {
      const content = fs.readFileSync(filePath, 'utf-8');
      expect(content).toContain('main');
      expect(content).toContain('release');
      expect(content).toContain('feat');
      expect(content).toContain('task');
    }
  });

  it('verifies that general configurations reference license-policy.yaml and pre-flight check commands', () => {
    const generalConfigs = [
      configFiles.copilot,
      configFiles.cursorCore,
      configFiles.claude,
      configFiles.antigravity,
    ];

    for (const filePath of generalConfigs) {
      const content = fs.readFileSync(filePath, 'utf-8');
      expect(content).toContain('license-policy.yaml');
      expect(content).toMatch(/check:fix|check --fix/);
      expect(content).toMatch(/verify:all|verify all/);
    }
  });

  it('verifies all core IDE rules map all 10 consolidated specialized roles directly', () => {
    const expectedRoles = [
      'agent-product-analyst',
      'agent-threat-modeler',
      'agent-privacy-officer',
      'agent-system-architect',
      'agent-qa-engineer',
      'agent-developer',
      'agent-expert-user',
      'agent-devops',
      'agent-auditor',
      'agent-adversary',
    ];
    const roleMappedConfigs = [
      configFiles.antigravity,
      configFiles.claude,
      configFiles.cursorCore,
      configFiles.copilot,
    ];
    for (const filePath of roleMappedConfigs) {
      const content = fs.readFileSync(filePath, 'utf-8');
      for (const role of expectedRoles) {
        expect(content, `${filePath} should contain ${role}`).toContain(role);
      }
    }
  });

  it('verifies Cursor product rules declare the ProductShape taxonomy and draft status', () => {
    const content = fs.readFileSync(configFiles.cursorProduct, 'utf-8');
    expect(content).toContain('ACT-');
    expect(content).toContain('UC-');
    expect(content).toContain('FR-');
    expect(content).toContain('status: draft');
    expect(content).toContain('Gherkin');
  });

  it('verifies Cursor quality rules declare deterministic quality thresholds', () => {
    const content = fs.readFileSync(configFiles.cursorQuality, 'utf-8');
    expect(content).toMatch(/Complejidad Ciclomática|Cyclomatic Complexity/i);
    expect(content).toMatch(/Índice de Mantenibilidad|Maintainability Index/i);
    expect(content).toContain('TDD');
    expect(content).toContain('license-policy.yaml');
  });

  it('verifies canonical workflow handoff template exists and enforces autonomy activation rule', () => {
    const templatePath = path.join(rootDir, 'templates/workflow/agent-handoff.template.md');
    expect(fs.existsSync(templatePath)).toBe(true);
    const content = fs.readFileSync(templatePath, 'utf-8');
    expect(content).toMatch(/Workflow Handoff|Handoff de Flujo de Trabajo/);
    expect(content).toContain('HUMAN_REVIEW_PLAN');
    expect(content).toContain('AUTONOMOUS');
    expect(content).toMatch(/Human Action Window|Ventana de Acción Humana/);
  });

  it('verifies all agent configurations document the Workflow Handoff protocol with autonomy condition', () => {
    const handoffConfigs = [
      canonicalProtocolPath,
      configFiles.copilot,
      configFiles.cursorCore,
      configFiles.claude,
      configFiles.antigravity,
    ];

    for (const filePath of handoffConfigs) {
      const content = fs.readFileSync(filePath, 'utf-8');
      expect(content).toMatch(/Workflow Handoff|Handoff de Flujo de Trabajo/);
      expect(content).toContain('HUMAN_REVIEW_PLAN');
      expect(content).toContain('agent-handoff.template.md');
      expect(content).toMatch(/Human Action Window|Ventana de Acci[oó]n Humana/i);
      expect(content).toMatch(/Clean Context Window Isolation/i);
    }
  });

  it('verifies that canonical protocol documents the technical security feedback loop between architect and threat modeler (#81)', () => {
    const content = fs.readFileSync(canonicalProtocolPath, 'utf-8');
    expect(content).toMatch(/TECHNICAL SECURITY(&| AND| & PRIVACY)? FEEDBACK LOOP|BUCLE DE RETORNO DE SEGURIDAD TÉCNICA/);
    expect(content).toMatch(/Technical Security(&| and| & Privacy)? Feedback Loop|Bucle de Retorno: Seguridad T[eé]cnica/i);
    const agArchAgent = fs.readFileSync(path.join(rootDir, '.agent/agents/agent-system-architect.md'), 'utf-8');
    expect(agArchAgent).toMatch(/technical security(&| and| & privacy)? feedback loop|bucle de retorno de seguridad t[eé]cnica/i);
  });

  it('verifies that canonical protocol and configurations document the post-development functional validation step (#83)', () => {
    const content = fs.readFileSync(canonicalProtocolPath, 'utf-8');
    expect(content).toMatch(/Post-Development Functional Validation|Validaci[oó]n Funcional Post-Desarrollo/i);
    expect(content).toMatch(/FUNCTIONAL VALIDATION MODE|MODO VALIDACI[OÓ]N FUNCIONAL/i);
    const agExpertAgent = fs.readFileSync(path.join(rootDir, '.agent/agents/agent-expert-user.md'), 'utf-8');
    expect(agExpertAgent).toMatch(/post-development functional validation|functional validation mode/i);
  });

  it('verifies that canonical protocol and Antigravity rules consolidate pre-merge code/license review into agent-auditor and security audit into agent-adversary', () => {
    const canonicalContent = fs.readFileSync(canonicalProtocolPath, 'utf-8');
    expect(canonicalContent).toContain('agent-auditor');
    expect(canonicalContent).toContain('agent-adversary');
    expect(canonicalContent).toContain('SOLID');
    expect(canonicalContent).toContain('YAGNI');
    expect(canonicalContent).toContain('CVSS v3.1');

    const agContent = fs.readFileSync(configFiles.antigravity, 'utf-8');
    expect(agContent).toContain('agent-auditor');
    expect(agContent).toContain('agent-adversary');
    expect(agContent).toContain('SOLID');
    expect(agContent).toContain('YAGNI');
  });

  it('verifies that canonical protocol and Antigravity rules define agent-devops with strict non-invasion guardrail and deployment discovery (#82)', () => {
    const canonicalContent = fs.readFileSync(canonicalProtocolPath, 'utf-8');
    expect(canonicalContent).toContain('agent-devops');
    expect(canonicalContent).toMatch(/NON-INVASION GUARDRAIL|GUARDRAIL DE NO INVAS[IÍ]ÓN/i);
    expect(canonicalContent).toMatch(/Deployment & CI\/CD Strategy Discovery/i);
    expect(canonicalContent).toContain('src/');

    const agDevopsAgent = fs.readFileSync(path.join(rootDir, '.agent/agents/agent-devops.md'), 'utf-8');
    expect(agDevopsAgent).toContain('agent-devops');
    expect(agDevopsAgent).toMatch(/NON-INVASION GUARDRAIL|GUARDRAIL DE NO INVAS[IÍ]ÓN/i);
    expect(agDevopsAgent).toMatch(/Deployment & CI\/CD Strategy Discovery/i);
    expect(canonicalContent).toMatch(/Cross-Workflow Audit|CROSS-WORKFLOW AUDIT/i);
    expect(canonicalContent).toMatch(/Remote Verification|REMOTE VERIFICATION/i);
    expect(agDevopsAgent).toMatch(/Cross-Workflow Audit/i);
    expect(agDevopsAgent).toMatch(/Remote Verification/i);
    expect(canonicalContent).toContain('src/');
  });

  it('verifies full-stack connectivity, Contract-First, 4 UI states, and zero fake-wiring guardrails across protocols and skills', () => {
    const canonicalContent = fs.readFileSync(canonicalProtocolPath, 'utf-8');
    expect(canonicalContent).toMatch(/Contract-First/i);
    expect(canonicalContent).toMatch(/Zero-Mock/i);
    expect(canonicalContent).toMatch(/Fake-Wiring/i);
    expect(canonicalContent).toMatch(/Loading.*Empty.*Error/is);
    expect(canonicalContent).toMatch(/console\.error/);

    const devAgent = fs.readFileSync(path.join(rootDir, '.agent/agents/agent-developer.md'), 'utf-8');
    expect(devAgent).toMatch(/Fake-Wiring/i);
    expect(devAgent).toMatch(/Loading.*Empty.*Error/is);
    expect(devAgent).toMatch(/console\.error/);

    const archAgent = fs.readFileSync(path.join(rootDir, '.agent/agents/agent-system-architect.md'), 'utf-8');
    expect(archAgent).toMatch(/Contract-First/i);

    const qaAgent = fs.readFileSync(path.join(rootDir, '.agent/agents/agent-qa-engineer.md'), 'utf-8');
    expect(qaAgent).toMatch(/Zero-Mock/i);

    const expertAgent = fs.readFileSync(path.join(rootDir, '.agent/agents/agent-expert-user.md'), 'utf-8');
    expect(expertAgent).toMatch(/Loading.*Empty.*Error/is);

    const auditorAgent = fs.readFileSync(path.join(rootDir, '.agent/agents/agent-auditor.md'), 'utf-8');
    expect(auditorAgent).toMatch(/Fake-Wiring/i);
  });

  it('verifies agent-system-architect and agent-developer enforce Modular & Hexagonal Architecture (Ports & Adapters) & exhaustive unit testing order across protocols and agent configs', () => {
    const filesToCheck = [
      canonicalProtocolPath,
      path.join(rootDir, '.agent/agents/agent-developer.md'),
      path.join(rootDir, '.claude/agents/agent-developer.md'),
      path.join(rootDir, '.cursor/rules/agent-developer.mdc'),
      path.join(rootDir, '.github/agents/agent-developer.agent.md'),
      configFiles.antigravityCode,
      configFiles.cursorQuality,
    ];

    for (const filePath of filesToCheck) {
      const content = fs.readFileSync(filePath, 'utf-8');
      expect(content, `${filePath} must enforce Modular & Hexagonal Architecture (Ports & Adapters) step`).toMatch(/Hexagonal.*Ports & Adapters/i);
      expect(content, `${filePath} must enforce inter-module interfaces step`).toMatch(/interfaces/i);
      expect(content, `${filePath} must enforce Happy Path testing`).toMatch(/Happy Path/i);
      expect(content, `${filePath} must enforce Sad Path testing`).toMatch(/Sad Path/i);
      expect(content, `${filePath} must enforce Boundary Values testing`).toMatch(/Boundary Values/i);
      expect(content, `${filePath} must enforce Null and Empty values testing`).toMatch(/Null.*Empty/is);
      expect(content, `${filePath} must enforce Mandatory Regression Verification`).toMatch(/Regression Verification/i);
      expect(content, `${filePath} must enforce Global Styles Protection`).toMatch(/Global Styles Protection|GLOBAL STYLES/i);
    }
    const archFiles = [
      path.join(rootDir, '.agent/agents/agent-system-architect.md'),
      path.join(rootDir, '.claude/agents/agent-system-architect.md'),
      path.join(rootDir, '.cursor/rules/agent-system-architect.mdc'),
      path.join(rootDir, '.github/agents/agent-system-architect.agent.md'),
    ];
    for (const filePath of archFiles) {
      const archContent = fs.readFileSync(filePath, 'utf-8');
      expect(archContent, `${filePath} must enforce Modular & Hexagonal Architecture (Ports & Adapters)`).toMatch(/Hexagonal.*Ports & Adapters/i);
    }
  });

  it('verifies agent-qa-engineer enforces E2E/UI testing, agreed project technology, and per-interactive-element Happy Path, Sad Path, and Boundary Values coverage (#130)', () => {
    const qaFiles = [
      canonicalProtocolPath,
      path.join(rootDir, '.agent/agents/agent-qa-engineer.md'),
      path.join(rootDir, '.claude/agents/agent-qa-engineer.md'),
      path.join(rootDir, '.cursor/rules/agent-qa-engineer.mdc'),
      path.join(rootDir, '.github/agents/agent-qa-engineer.agent.md'),
      configFiles.antigravityTesting,
      configFiles.cursorTesting,
    ];

    for (const filePath of qaFiles) {
      const content = fs.readFileSync(filePath, 'utf-8');
      expect(content, `${filePath} must enforce E2E and UI tests`).toMatch(/End-to-End.*E2E|E2E.*UI/is);
      expect(content, `${filePath} must enforce agreed project technology`).toMatch(/agreed.*project.*technology|agreed.*technology|project.*technology/i);
      expect(content, `${filePath} must enforce per-interactive-element testing`).toMatch(/interactive.*element|element.*interact/i);
      expect(content, `${filePath} must enforce Happy Path per interactive element`).toMatch(/Happy Path/i);
      expect(content, `${filePath} must enforce Sad Path per interactive element`).toMatch(/Sad Path/i);
      expect(content, `${filePath} must enforce Boundary Values per interactive element`).toMatch(/Boundary Values/i);
      expect(content, `${filePath} must explicitly mandate external tools such as Playwright or FlatUI`).toMatch(/Playwright|FlatUI/i);
    }
  });

  it('verifies the 3 lifecycle workflow skills (Greenfield, Legacy Onboarding, Increment) exist across all IDEs without drift', async () => {
    const {
      LIFECYCLE_SKILL_TEMPLATES,
      renderAntigravitySkillFile,
      renderClaudeSkillFile,
      renderCursorSkillFile,
      renderCopilotSkillFile,
    } = await import('../src/init/index.js');
    expect(LIFECYCLE_SKILL_TEMPLATES.map((s) => s.id)).toEqual([
      'aisdlc-greenfield',
      'aisdlc-legacy-onboarding',
      'aisdlc-increment',
      'aisdlc-inspector',
      'aisdlc-doctor-migrate',
      'aisdlc-release-compliance',
      'aisdlc-security-sca-triage',
      'aisdlc-bdd-gherkin',
      'aisdlc-spot-audit',
    ]);

    for (const skill of LIFECYCLE_SKILL_TEMPLATES) {
      // Antigravity
      const agPath = path.join(rootDir, `.agent/skills/${skill.id}/SKILL.md`);
      expect(fs.existsSync(agPath), `Antigravity lifecycle skill ${skill.id} must exist at ${agPath}`).toBe(true);
      expect(fs.readFileSync(agPath, 'utf-8').replace(/\r\n/g, '\n')).toBe(
        renderAntigravitySkillFile(skill).replace(/\r\n/g, '\n')
      );

      // Claude Code
      const claudePath = path.join(rootDir, `.claude/skills/${skill.id}/SKILL.md`);
      expect(fs.existsSync(claudePath), `Claude lifecycle skill ${skill.id} must exist at ${claudePath}`).toBe(true);
      expect(fs.readFileSync(claudePath, 'utf-8').replace(/\r\n/g, '\n')).toBe(
        renderClaudeSkillFile(skill).replace(/\r\n/g, '\n')
      );

      // Cursor
      const cursorPath = path.join(rootDir, `.cursor/rules/${skill.id}.mdc`);
      expect(fs.existsSync(cursorPath), `Cursor lifecycle rule ${skill.id} must exist at ${cursorPath}`).toBe(true);
      expect(fs.readFileSync(cursorPath, 'utf-8').replace(/\r\n/g, '\n')).toBe(
        renderCursorSkillFile(skill).replace(/\r\n/g, '\n')
      );

      // Copilot
      const copilotPath = path.join(rootDir, `.github/agents/${skill.id}.agent.md`);
      expect(fs.existsSync(copilotPath), `Copilot lifecycle agent ${skill.id} must exist at ${copilotPath}`).toBe(true);
      expect(fs.readFileSync(copilotPath, 'utf-8').replace(/\r\n/g, '\n')).toBe(
        renderCopilotSkillFile(skill).replace(/\r\n/g, '\n')
      );
    }
  });

  it('verifies all 10 specialized agent skills exist in .claude/skills without drift', async () => {
    const { SPECIALIZED_AGENT_TEMPLATES, renderClaudeAgentFile } = await import('../src/init/index.js');
    for (const agent of SPECIALIZED_AGENT_TEMPLATES) {
      const claudeSkillPath = path.join(rootDir, `.claude/skills/${agent.id}/SKILL.md`);
      expect(fs.existsSync(claudeSkillPath), `Claude agent skill ${agent.id} must exist at ${claudeSkillPath}`).toBe(true);
      expect(fs.readFileSync(claudeSkillPath, 'utf-8').replace(/\r\n/g, '\n')).toBe(
        renderClaudeAgentFile(agent).replace(/\r\n/g, '\n')
      );
    }
  });

  it('verifies all 10 specialized agent definitions exist in .agent, .cursor, and .github without drift', async () => {
    const {
      SPECIALIZED_AGENT_TEMPLATES,
      renderAntigravityAgentFile,
      renderCursorAgentFile,
      renderCopilotAgentFile,
      renderClaudeAgentFile,
    } = await import('../src/init/index.js');

    for (const agent of SPECIALIZED_AGENT_TEMPLATES) {
      // Antigravity specialized agents reside in .agent/agents, not duplicated in .agent/skills
      const agSkillPath = path.join(rootDir, `.agent/skills/${agent.id}`);
      expect(fs.existsSync(agSkillPath), `Antigravity agent ${agent.id} must not be duplicated under .agent/skills`).toBe(false);

      // Antigravity agents
      const agAgentPath = path.join(rootDir, `.agent/agents/${agent.id}.md`);
      expect(fs.existsSync(agAgentPath), `Antigravity agent ${agent.id} must exist at ${agAgentPath}`).toBe(true);
      expect(fs.readFileSync(agAgentPath, 'utf-8').replace(/\r\n/g, '\n')).toBe(
        renderAntigravityAgentFile(agent).replace(/\r\n/g, '\n')
      );

      // Cursor rules
      const cursorRulePath = path.join(rootDir, `.cursor/rules/${agent.id}.mdc`);
      expect(fs.existsSync(cursorRulePath), `Cursor agent rule ${agent.id} must exist at ${cursorRulePath}`).toBe(true);
      expect(fs.readFileSync(cursorRulePath, 'utf-8').replace(/\r\n/g, '\n')).toBe(
        renderCursorAgentFile(agent).replace(/\r\n/g, '\n')
      );

      // Claude agents
      const claudeAgentPath = path.join(rootDir, `.claude/agents/${agent.id}.md`);
      expect(fs.existsSync(claudeAgentPath), `Claude agent ${agent.id} must exist at ${claudeAgentPath}`).toBe(true);
      expect(fs.readFileSync(claudeAgentPath, 'utf-8').replace(/\r\n/g, '\n')).toBe(
        renderClaudeAgentFile(agent).replace(/\r\n/g, '\n')
      );

      // GitHub Copilot agents
      const copilotAgentPath = path.join(rootDir, `.github/agents/${agent.id}.agent.md`);
      expect(fs.existsSync(copilotAgentPath), `Copilot agent ${agent.id} must exist at ${copilotAgentPath}`).toBe(true);
      expect(fs.readFileSync(copilotAgentPath, 'utf-8').replace(/\r\n/g, '\n')).toBe(
        renderCopilotAgentFile(agent).replace(/\r\n/g, '\n')
      );
    }
  });
  it('verifies all 3 lifecycle skills document the mandatory transversal loop with agent-auditor and agent-adversary and max 2 correction rounds', async () => {
    const { LIFECYCLE_SKILL_TEMPLATES } = await import('../src/init/index.js');
    const lifecycleOrchestrators = new Set(['aisdlc-greenfield', 'aisdlc-legacy-onboarding', 'aisdlc-increment']);
    for (const skill of LIFECYCLE_SKILL_TEMPLATES.filter((s) => lifecycleOrchestrators.has(s.id))) {
      expect(skill.body).toMatch(/agent-auditor/);
      expect(skill.body).toMatch(/agent-adversary/);
      expect(skill.body).toMatch(/2 correction rounds/i);
    }
  });

  it('verifies greenfield inception enforces iterative discovery up to 15 questions, explicit UI/interaction modality, and forbids library-only MVPs for human-facing products', async () => {
    const { LIFECYCLE_SKILL_TEMPLATES, SPECIALIZED_AGENT_TEMPLATES } = await import('../src/init/index.js');
    const greenfield = LIFECYCLE_SKILL_TEMPLATES.find((s) => s.id === 'aisdlc-greenfield');
    expect(greenfield).toBeDefined();
    expect(greenfield!.body).toMatch(/15 questions/i);
    expect(greenfield!.body).toMatch(/FORBIDDEN Library-Only MVP for Human-Facing Products/);
    expect(greenfield!.body).toMatch(/Web UI.*Desktop GUI.*Console/is);

    const productAnalyst = SPECIALIZED_AGENT_TEMPLATES.find((a) => a.id === 'agent-product-analyst');
    expect(productAnalyst).toBeDefined();
    expect(productAnalyst!.body).toMatch(/15 questions/i);
    expect(productAnalyst!.body).toMatch(/\/grill-me/i);
    expect(productAnalyst!.body).toMatch(/Socratic Decision-Tree/i);
    expect(productAnalyst!.body).toMatch(/Read-First Rule/i);
    expect(productAnalyst!.body).toMatch(/\(Recommended\)/);
    expect(productAnalyst!.body).toMatch(/No-Premature-Drafting Gate/i);
    expect(productAnalyst!.body).toMatch(/ANTI-LIBRARY-ONLY MVP/i);
    expect(productAnalyst!.body).toMatch(/Plain-Language Journey Elicitation/i);
    expect(productAnalyst!.body).toMatch(/persona.*stages.*touchpoints.*pain-points.*related-use-cases/is);
    expect(productAnalyst!.body).toMatch(/Bootstrap 5.*Fluent.*ANSI/is);

    const canonicalContent = fs.readFileSync(canonicalProtocolPath, 'utf-8');
    expect(canonicalContent).toMatch(/\/grill-me/i);
    expect(canonicalContent).toMatch(/READ-FIRST RULE/i);
    expect(canonicalContent).toMatch(/NO-PREMATURE-DRAFTING GATE/i);
  });

  it('verifies agent-developer and agent-auditor enforce modern visual aesthetics and skills-first implementation', async () => {
    const { SPECIALIZED_AGENT_TEMPLATES } = await import('../src/init/index.js');
    const developer = SPECIALIZED_AGENT_TEMPLATES.find((a) => a.id === 'agent-developer');
    expect(developer).toBeDefined();
    expect(developer!.body).toMatch(/Skills-First Implementation Directive/i);
    expect(developer!.body).toMatch(/Modern Visual Aesthetics & Design Standards/i);
    expect(developer!.body).toMatch(/Bootstrap 5/);
    expect(developer!.body).toMatch(/Spectre\.Console|Rich|Ink|Chalk/);

    const auditor = SPECIALIZED_AGENT_TEMPLATES.find((a) => a.id === 'agent-auditor');
    expect(auditor).toBeDefined();
    expect(auditor!.body).toMatch(/Block Unstyled & Non-Compliant Interfaces/i);
  });

  it('verifies all deployed skills in .agent/skills and .claude/skills have valid frontmatter and non-broken ./references/*.md links', async () => {
    const { verifySkillsIntegrity } = await import('../src/verifiers/skill-integrity.js');
    const result = verifySkillsIntegrity(rootDir);
    expect(result.violations).toEqual([]);
    expect(result.success).toBe(true);
    expect(result.checkedSkills).toBeGreaterThanOrEqual(16);
  });

  it('verifies agent-auditor and agent-adversary enforce strict round-2 re-audit rules without downgrading blocking defects', async () => {
    const { SPECIALIZED_AGENT_TEMPLATES } = await import('../src/init/index.js');
    const auditor = SPECIALIZED_AGENT_TEMPLATES.find((a) => a.id === 'agent-auditor');
    const adversary = SPECIALIZED_AGENT_TEMPLATES.find((a) => a.id === 'agent-adversary');
    expect(auditor).toBeDefined();
    expect(adversary).toBeDefined();
    expect(auditor!.body).toMatch(/Round.?2|2nd round/i);
    expect(auditor!.body).toMatch(/downgrade|degrade/i);
    expect(adversary!.body).toMatch(/Round.?2|2nd round/i);

    const deployedAuditor = fs.readFileSync(path.join(rootDir, '.agent/agents/agent-auditor.md'), 'utf-8');
    const deployedAdversary = fs.readFileSync(path.join(rootDir, '.agent/agents/agent-adversary.md'), 'utf-8');
    expect(deployedAuditor).toMatch(/Round.?2|2nd round/i);
    expect(deployedAdversary).toMatch(/Round.?2|2nd round/i);
  });

  it('verifies agent-auditor mandates auditing every interactive UI control and blocking smoke-only or incomplete E2E tests (CHG-094)', async () => {
    const { SPECIALIZED_AGENT_TEMPLATES } = await import('../src/init/index.js');
    const auditorTemplate = SPECIALIZED_AGENT_TEMPLATES.find((a) => a.id === 'agent-auditor');
    expect(auditorTemplate).toBeDefined();

    const targets: Array<{ label: string; content: string }> = [
      { label: 'SPECIALIZED_AGENT_TEMPLATES[agent-auditor]', content: auditorTemplate!.body },
      { label: 'process/09_agent_protocols.md', content: fs.readFileSync(canonicalProtocolPath, 'utf-8') },
      { label: '.agent/agents/agent-auditor.md', content: fs.readFileSync(path.join(rootDir, '.agent/agents/agent-auditor.md'), 'utf-8') },
      { label: '.claude/agents/agent-auditor.md', content: fs.readFileSync(path.join(rootDir, '.claude/agents/agent-auditor.md'), 'utf-8') },
      { label: '.claude/skills/agent-auditor/SKILL.md', content: fs.readFileSync(path.join(rootDir, '.claude/skills/agent-auditor/SKILL.md'), 'utf-8') },
      { label: '.cursor/rules/agent-auditor.mdc', content: fs.readFileSync(path.join(rootDir, '.cursor/rules/agent-auditor.mdc'), 'utf-8') },
      { label: '.github/agents/agent-auditor.agent.md', content: fs.readFileSync(path.join(rootDir, '.github/agents/agent-auditor.agent.md'), 'utf-8') },
    ];

    for (const { label, content } of targets) {
      expect(content, `${label} must mandate auditing every interactive UI control`).toMatch(
        /every interactive.*control|interactive.*control.*UI component/i
      );
      expect(content, `${label} must flag shallow smoke-only tests as [BLOCKING_DEFECT]`).toMatch(
        /smoke[- ]only|GotoAsync/i
      );
      expect(content, `${label} must require Happy Path, Sad Path, and Boundary Values E2E coverage`).toMatch(
        /Happy Path.*Sad Path.*Boundary Values/is
      );
      expect(content, `${label} must require all 4 UI states (Loading, Empty, Error, Nominal) in E2E coverage`).toMatch(
        /Loading.*Empty.*Error.*Nominal/is
      );
      expect(content, `${label} must classify violations as [BLOCKING_DEFECT]`).toContain('[BLOCKING_DEFECT]');
    }
  });
});

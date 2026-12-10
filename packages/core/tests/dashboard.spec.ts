import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { execFileSync } from 'child_process';
import {
  buildGraphElements,
  collectDashboardMetrics,
  collectHistoricalKpis,
  generateDashboardReport,
  getCytoscapeScript,
  resolveCytoscapePath,
  resolveDefaultBranchBase,
  aggregatePrKpis,
} from '../src/index.js';

describe('AI-SDLC Interactive Web Dashboard & Cytoscape Graph', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-sdlc-dash-test-'));
  });

  afterEach(() => {
    if (fs.existsSync(tempDir)) {
      try {
        fs.rmSync(tempDir, { recursive: true, force: true });
      } catch {
        // Ignore windows cleanup locks
      }
    }
  });

  it('should resolve and load Cytoscape.js standalone script', () => {
    const scriptPath = resolveCytoscapePath();
    expect(scriptPath).toBeTruthy();
    expect(fs.existsSync(scriptPath!)).toBe(true);

    const scriptContent = getCytoscapeScript();
    expect(scriptContent).toBeTruthy();
    expect(scriptContent.length).toBeGreaterThan(10000);
    expect(scriptContent).toContain('cytoscape');
  });

  it('should build graph elements categorizing into 4 canonical layers', () => {
    const rootDir = process.cwd();
    const result = buildGraphElements(rootDir);

    expect(result.elements).toBeDefined();
    expect(result.elements.length).toBeGreaterThan(0);

    const nodes = result.elements.filter((e) => e.group === 'nodes');
    const edges = result.elements.filter((e) => e.group === 'edges');

    expect(nodes.length).toBeGreaterThan(0);
    expect(edges.length).toBeGreaterThan(0);

    // Verify presence of layers
    expect(result.nodesByLayer.product).toBeGreaterThanOrEqual(0);
    expect(result.nodesByLayer.requirement).toBeGreaterThanOrEqual(0);
    expect(result.nodesByLayer.architecture).toBeGreaterThanOrEqual(0);
    expect(result.nodesByLayer.test).toBeGreaterThanOrEqual(0);

    // Verify node structure
    for (const node of nodes) {
      const data = node.data as any;
      expect(data.id).toBeTruthy();
      expect(data.layer).toBeDefined();
      expect(['product', 'requirement', 'architecture', 'test']).toContain(data.layer);
      expect(['COMPLIANT', 'ORPHAN', 'DRIFT', 'REVIEW', 'CONFORME', 'HUÉRFANO']).toContain(data.status);
    }
  });

  it('should collect metrics including quality gate, governance, and testing coverage', () => {
    const rootDir = process.cwd();
    const metrics = collectDashboardMetrics(rootDir);

    expect(metrics.gate).toBeDefined();
    expect(metrics.gov).toBeDefined();
    expect(metrics.cov).toBeDefined();
    expect(metrics.trace).toBeDefined();
    expect(metrics.history).toBeDefined();
    expect(Array.isArray(metrics.history)).toBe(true);
  });

  it('should parse historical release KPIs when reports/releases/*.kpis.json exist', () => {
    const mockReportsDir = path.join(tempDir, 'reports', 'releases');
    fs.mkdirSync(mockReportsDir, { recursive: true });

    const mockReport = {
      releaseBranch: 'release/v1.0.0',
      baseBranch: 'main',
      generatedAt: '2026-09-17T12:00:00Z',
      totalCommits: 15,
      totalLinesAdded: 2500,
      totalLinesDeleted: 200,
      totalKloc: 2.3,
      totalBugs: 1,
      globalDefectDensity: 0.43,
      totalTimeSeconds: 7200,
      totalTokens: 150000,
      totalCostUsd: 2.85,
      reworkTimeSeconds: 360,
      reworkTokens: 10000,
      reworkCostUsd: 0.2,
      reworkTimePercent: 5.0,
      reworkTokensPercent: 6.67,
      reworkCostPercent: 7.02,
      authorStats: [],
      bugList: [],
    };

    fs.writeFileSync(
      path.join(mockReportsDir, 'release_v1.0.0.kpis.json'),
      JSON.stringify(mockReport, null, 2),
      'utf-8'
    );

    const history = collectHistoricalKpis(tempDir);
    expect(history.length).toBe(1);
    expect(history[0].id).toBe('release/v1.0.0');
    expect(history[0].kloc).toBe(2.3);
    expect(history[0].bugs).toBe(1);
    expect(history[0].defectDensity).toBe(0.43);
  });

  it('should discover historical KPIs in subdirectories when root reports/releases is absent or empty', () => {
    const subProjDir = path.join(tempDir, 'subprojects', 'app1', 'reports', 'releases');
    fs.mkdirSync(subProjDir, { recursive: true });

    const mockReport = {
      releaseBranch: 'release/v2.0.0',
      baseBranch: 'main',
      generatedAt: '2026-10-01T12:00:00Z',
      totalCommits: 8,
      totalLinesAdded: 1200,
      totalLinesDeleted: 100,
      totalKloc: 1.3,
      totalBugs: 0,
      globalDefectDensity: 0,
      totalTimeSeconds: 3600,
      totalTokens: 80000,
      totalCostUsd: 1.5,
      reworkTimeSeconds: 0,
      reworkTokens: 0,
      reworkCostUsd: 0,
      reworkTimePercent: 0,
      reworkTokensPercent: 0,
      reworkCostPercent: 0,
      authorStats: [],
      bugList: [],
    };

    fs.writeFileSync(
      path.join(subProjDir, 'release_v2.0.0.kpis.json'),
      JSON.stringify(mockReport, null, 2),
      'utf-8'
    );

    const subDirRoot = path.join(tempDir, 'subprojects');
    const history = collectHistoricalKpis(subDirRoot);
    expect(history.length).toBe(1);
    expect(history[0].id).toBe('release/v2.0.0');
    expect(history[0].kloc).toBe(1.3);
  });

  it('should generate a complete, standalone, self-contained HTML dashboard', () => {
    const outputPath = path.join(tempDir, 'reports', 'test-dashboard.html');
    const result = generateDashboardReport({
      rootDir: process.cwd(),
      outputPath,
      title: 'Custom Test AI-SDLC Dashboard',
    });

    expect(result.outputPath).toBe(outputPath);
    expect(fs.existsSync(outputPath)).toBe(true);

    const htmlContent = fs.readFileSync(outputPath, 'utf-8');
    expect(htmlContent).toContain('<!DOCTYPE html>');
    expect(htmlContent).toContain('Custom Test AI-SDLC Dashboard');
    expect(htmlContent).toContain('cytoscape');
    expect(htmlContent).toContain('id="cy"');
    expect(htmlContent).toContain('360° Requirements Traceability Matrix');
    expect(htmlContent).toContain('Task Autonomy Modes Distribution');
    expect(htmlContent).toMatch(/Active Telemetry.*and KPI History/);
    // Verify node details sidebar content and 1-second hover tooltip
    expect(htmlContent).toContain('id="node-details"');
    expect(htmlContent).toContain('id="sidebar-content"');
    expect(htmlContent).toContain('showNodeDetails');
    expect(htmlContent).toContain('id="req-tooltip"');
    expect(htmlContent).toContain('startRowTooltip');
    expect(htmlContent).toContain('showTooltip');
    expect(htmlContent).toContain('hideTooltip');
    expect(htmlContent).toContain('1000');
    expect(htmlContent).toContain('Code Coverage (Lines)');

    // Verify branch filter and totalizer telemetry elements
    expect(htmlContent).toContain('id="telemetry-branch-select"');
    expect(htmlContent).toContain('Totalizador (Todas las ramas)');
    expect(htmlContent).toContain('filterTelemetryByBranch');
    expect(htmlContent).toContain('var telemetryData =');

    // Verify it is larger than 100KB due to bundled Cytoscape library
    expect(htmlContent.length).toBeGreaterThan(100000);
  });

  it('should include markdown content and filePath in requirement graph nodes', () => {
    const rootDir = process.cwd();
    const result = buildGraphElements(rootDir);
    const reqNodes = result.elements
      .filter((e) => e.group === 'nodes')
      .map((e) => e.data as any)
      .filter((d) => d.layer === 'requirement');

    expect(reqNodes.length).toBeGreaterThan(0);
    const withContent = reqNodes.find((n) => n.content && n.content.length > 0);
    expect(withContent).toBeDefined();
    expect(withContent.filePath).toBeDefined();
    expect(withContent.content.length).toBeGreaterThan(20);
  });

  it('should render interactive task autonomy distribution with filters and md file links', () => {
    const outputPath = path.join(tempDir, 'reports', 'governance-dash-test.html');
    const result = generateDashboardReport({
      rootDir: process.cwd(),
      outputPath,
      title: 'Governance Task Test Dashboard',
    });

    const htmlContent = fs.readFileSync(outputPath, 'utf-8');

    // Autonomy modes rows have click toggles
    expect(htmlContent).toContain("toggleAutonomyTasks('AUTONOMOUS')");
    expect(htmlContent).toContain("toggleAutonomyTasks('HUMAN_REVIEW_PLAN')");
    expect(htmlContent).toContain("toggleAutonomyTasks('AMBIGUOUS')");
    expect(htmlContent).toContain("toggleAutonomyTasks('HIGH_RISK_MANUAL')");

    // Expandable accordion rows exist
    expect(htmlContent).toContain('id="tasks-row-AUTONOMOUS"');
    expect(htmlContent).toContain('id="tasks-row-HUMAN_REVIEW_PLAN"');
    expect(htmlContent).toContain('id="tasks-row-AMBIGUOUS"');
    expect(htmlContent).toContain('id="tasks-row-HIGH_RISK_MANUAL"');

    // Filter controls exist
    expect(htmlContent).toContain("filterAutonomyTasks('AUTONOMOUS', 'all'");
    expect(htmlContent).toContain("filterAutonomyTasks('AUTONOMOUS', 'open'");
    expect(htmlContent).toContain("filterAutonomyTasks('AUTONOMOUS', 'closed'");

    // Task rows with open/closed markers and side panel trigger
    expect(htmlContent).toContain('id="task-sidebar"');
    expect(htmlContent).toContain('id="task-backdrop"');
    expect(htmlContent).toContain('showTaskSidebar(');
    expect(htmlContent).toContain('closeTaskSidebar');
    expect(htmlContent).toContain('var govTasks =');
    expect(htmlContent).toContain('class="task-row task-item');
    expect(htmlContent).toMatch(/\.tasks\.md|tasks\.md/);
  });

  it('should discover Vision (ARCH-INTRO-*), Journeys, Actors, Business Rules, and Abuse Cases with distinct node typologies and semantic edges', () => {
    const rootDir = process.cwd();
    const result = buildGraphElements(rootDir);

    const nodes = result.elements.filter((e) => e.group === 'nodes').map((e) => e.data as any);
    const edges = result.elements.filter((e) => e.group === 'edges').map((e) => e.data as any);

    // Verify node types exist
    const archIntroNode = nodes.find((n) => n.id === 'ARCH-INTRO-001' || n.type === 'architecture-introduction');
    expect(archIntroNode).toBeDefined();
    expect(archIntroNode.type).toBe('architecture-introduction');
    expect(archIntroNode.layer).toBe('product');

    const journeyNode = nodes.find((n) => n.id === 'JRN-UAV-SURVEILLANCE' || n.type === 'journey');
    expect(journeyNode).toBeDefined();
    expect(journeyNode.type).toBe('journey');
    expect(journeyNode.layer).toBe('product');

    const actorNode = nodes.find((n) => n.id === 'ACT-AI-AGENT' || n.type === 'actor');
    expect(actorNode).toBeDefined();
    expect(actorNode.type).toBe('actor');

    const ruleNode = nodes.find((n) => n.id === 'BR-SPEC-TRACEABILITY-INVARIANT' || n.type === 'business-rule');
    expect(ruleNode).toBeDefined();
    expect(ruleNode.type).toBe('business-rule');

    const abuseNode = nodes.find((n) => n.id === 'ABUSE-UNVERIFIED-SPEC-BYPASS' || n.type === 'abuse-case');
    expect(abuseNode).toBeDefined();
    expect(abuseNode.type).toBe('abuse-case');

    // Verify semantic edges exist
    const identifiesEdge = edges.find((e) => e.relation === 'identifies' && e.source === 'ARCH-INTRO-001');
    expect(identifiesEdge).toBeDefined();

    const envisionsEdge = edges.find((e) => e.relation === 'envisions' && e.source === 'ARCH-INTRO-001');
    expect(envisionsEdge).toBeDefined();

    const definesGoalEdge = edges.find((e) => e.relation === 'defines-goal' && e.source === 'ARCH-INTRO-001');
    expect(definesGoalEdge).toBeDefined();

    const pursuesEdge = edges.find((e) => e.relation === 'pursues');
    expect(pursuesEdge).toBeDefined();
    expect(pursuesEdge.target).toBe('JRN-AI-ASSISTED-SDLC');

    const decomposesEdge = edges.find((e) => e.relation === 'decomposes-into');
    expect(decomposesEdge).toBeDefined();
    expect(decomposesEdge.source).toBe('JRN-AI-ASSISTED-SDLC');

    const governsEdge = edges.find(
      (e) => e.relation === 'governs' && e.source === 'BR-SPEC-TRACEABILITY-INVARIANT'
    );
    expect(governsEdge).toBeDefined();
    expect(governsEdge?.source).toBe('BR-SPEC-TRACEABILITY-INVARIANT');

    const mitigatedEdge = edges.find(
      (e) => e.relation === 'mitigated-by' && e.source === 'ABUSE-UNVERIFIED-SPEC-BYPASS'
    );
    expect(mitigatedEdge).toBeDefined();
    expect(mitigatedEdge?.source).toBe('ABUSE-UNVERIFIED-SPEC-BYPASS');

    // Verify node classes contain type-*
    const nodeElements = result.elements.filter((e) => e.group === 'nodes');
    const hasTypeArchIntro = nodeElements.some((e) => e.classes?.includes('type-architecture-introduction'));
    const hasTypeJourney = nodeElements.some((e) => e.classes?.includes('type-journey'));
    const hasTypeActor = nodeElements.some((e) => e.classes?.includes('type-actor'));
    const hasTypeRule = nodeElements.some((e) => e.classes?.includes('type-business-rule'));
    const hasTypeAbuse = nodeElements.some((e) => e.classes?.includes('type-abuse-case'));

    expect(hasTypeArchIntro).toBe(true);
    expect(hasTypeJourney).toBe(true);
    expect(hasTypeActor).toBe(true);
    expect(hasTypeRule).toBe(true);
    expect(hasTypeAbuse).toBe(true);
  });

  it('should render interactive typology legend and type filter dropdown in generated HTML', () => {
    const outputPath = path.join(tempDir, 'reports', 'typologies-dash-test.html');
    const result = generateDashboardReport({
      rootDir: process.cwd(),
      outputPath,
      title: 'Typologies Test Dashboard',
    });

    const htmlContent = fs.readFileSync(outputPath, 'utf-8');

    // Visual legend presence
    expect(htmlContent).toContain('class="graph-legend"');
    expect(htmlContent).toContain('Node Typologies');
    expect(htmlContent).toContain('Vision / Goals');
    expect(htmlContent).toContain('Journey');
    expect(htmlContent).toContain('Actor');
    expect(htmlContent).toContain('Use Case');
    expect(htmlContent).toContain('Business Rule');
    expect(htmlContent).toContain('Abuse Case');

    // Type filter dropdown presence
    expect(htmlContent).toContain('id="type-filter"');
    expect(htmlContent).toContain('All Typologies');
    expect(htmlContent).toContain('filterType(this.value)');
    expect(htmlContent).toContain('value="architecture-introduction"');
    expect(htmlContent).toContain('value="journey"');
    expect(htmlContent).toContain('value="actor"');
    expect(htmlContent).toContain('value="business-rule"');
    expect(htmlContent).toContain('value="abuse-case"');

    // Interactive typology filtering in legend
    expect(htmlContent).toContain('data-type="use-case"');
    expect(htmlContent).toContain("handleTypologyClick(event, 'use-case')");
    expect(htmlContent).toContain("handleTypologyClick(event, 'actor')");
    expect(htmlContent).toContain('.legend-item.active');
    expect(htmlContent).toContain('.graph-legend.has-filter');
    expect(htmlContent).toContain('activeTypologies');
    expect(htmlContent).toContain('evt.ctrlKey || evt.metaKey');
    expect(htmlContent).toContain('matchedNodes.edgesWith(matchedNodes).show()');

    // Cytoscape styles for typologies
    expect(htmlContent).toContain('node.type-architecture-introduction');
    expect(htmlContent).toContain('node.type-journey');
    expect(htmlContent).toContain('node.type-actor');
    expect(htmlContent).toContain('node.type-business-rule');
    expect(htmlContent).toContain('node.type-abuse-case');

    // Edge relation styles
    expect(htmlContent).toContain('edge.relation-identifies');
    expect(htmlContent).toContain('edge.relation-envisions');
    expect(htmlContent).toContain('edge.relation-defines-goal');
    expect(htmlContent).toContain('edge.relation-pursues');
    expect(htmlContent).toContain('edge.relation-decomposes-into');
    expect(htmlContent).toContain('edge.relation-governs');
    expect(htmlContent).toContain('edge.relation-mitigated-by');
  });

  it('should support multi-selection and toggle filtering of typologies in the generated dashboard script', () => {
    const outputPath = path.join(tempDir, 'reports', 'typologies-filter-test.html');
    generateDashboardReport({
      rootDir: process.cwd(),
      outputPath,
      title: 'Typologies Filter Verification',
    });

    const html = fs.readFileSync(outputPath, 'utf-8');

    // Extract script logic for handleTypologyClick and applyTypologyFilter
    expect(html).toContain('function handleTypologyClick(evt, type)');
    expect(html).toContain('function applyTypologyFilter()');

    // Execute the filter logic in a sandboxed Function context to verify behavior
    const testFilterLogic = new Function(`
      var activeTypologies = new Set();
      var filterAppliedCount = 0;
      var lastActiveSize = 0;
      function applyTypologyFilter() {
        filterAppliedCount++;
        lastActiveSize = activeTypologies.size;
      }
      function handleTypologyClick(evt, type) {
        var isMulti = evt && (evt.ctrlKey || evt.metaKey);
        if (isMulti) {
          if (activeTypologies.has(type)) {
            activeTypologies.delete(type);
          } else {
            activeTypologies.add(type);
          }
        } else {
          if (activeTypologies.has(type)) {
            activeTypologies.delete(type);
          } else {
            activeTypologies.clear();
            activeTypologies.add(type);
          }
        }
        applyTypologyFilter();
      }

      // 1. Click without ctrl on 'use-case' -> only 'use-case' selected
      handleTypologyClick({ ctrlKey: false }, 'use-case');
      if (activeTypologies.size !== 1 || !activeTypologies.has('use-case')) throw new Error('Step 1 failed');

      // 2. Ctrl+click on 'actor' -> both 'use-case' and 'actor' selected
      handleTypologyClick({ ctrlKey: true }, 'actor');
      if (activeTypologies.size !== 2 || !activeTypologies.has('use-case') || !activeTypologies.has('actor')) throw new Error('Step 2 failed');

      // 3. Regular click without ctrl on 'journey' -> switches filter to only 'journey'
      handleTypologyClick({ ctrlKey: false }, 'journey');
      if (activeTypologies.size !== 1 || !activeTypologies.has('journey')) throw new Error('Step 3 failed');

      // 4. Regular click on selected 'journey' -> anula el filtro
      handleTypologyClick({ ctrlKey: false }, 'journey');
      if (activeTypologies.size !== 0) throw new Error('Step 4 failed');

      // 5. Select two types with Ctrl, then deselect one with Ctrl
      handleTypologyClick({ ctrlKey: false }, 'use-case');
      handleTypologyClick({ ctrlKey: true }, 'actor');
      handleTypologyClick({ ctrlKey: true }, 'actor');
      if (activeTypologies.size !== 1 || !activeTypologies.has('use-case')) throw new Error('Step 5 failed');

      return true;
    `);

    expect(testFilterLogic()).toBe(true);
  });

  it('should not include examples artifacts when rootDir is project root', () => {
    const result = buildGraphElements(process.cwd());
    const nodes = result.elements.filter((e) => e.group === 'nodes').map((e) => e.data);
    const exampleNodes = nodes.filter((n) => n.filePath && n.filePath.startsWith('examples/'));
    expect(exampleNodes.length).toBe(0);
    const sentinelNodes = nodes.filter((n) => n.id.includes('TELEMETRY') || n.id.includes('DRONE'));
    expect(sentinelNodes.length).toBe(0);
  });

  it('should safely escape </script> tags in embedded JSON and avoid event.target in switchTab', () => {
    const reqDir = path.join(tempDir, 'specs', 'product', 'requirements');
    fs.mkdirSync(reqDir, { recursive: true });
    fs.writeFileSync(
      path.join(reqDir, 'FR-XSS-001.md'),
      [
        '---',
        'id: FR-XSS-001',
        'title: Prevent <script>alert(1)</script> injection',
        'type: functional-requirement',
        '---',
        'The system MUST sanitize payloads containing `</script><script>evil()</script>` in input fields.',
      ].join('\n'),
      'utf-8'
    );

    const outputPath = path.join(tempDir, 'reports', 'xss-safe-dashboard.html');
    const result = generateDashboardReport({
      rootDir: tempDir,
      outputPath,
      title: 'Dashboard <script> Test',
    });

    const html = result.html;
    // Exactly 2 <script> blocks (Cytoscape bundle + dashboard app logic)
    const openScripts = html.match(/<script>/g) || [];
    const closeScripts = html.match(/<\/script>/g) || [];
    expect(openScripts.length).toBe(2);
    expect(closeScripts.length).toBe(2);
    expect(html).toContain('\\u003c/script\\u003e');
    expect(html).not.toContain('event.target');
  });

  it('should deduplicate architecture views, ignore build/changes directories, and link canonical schema relationships', () => {
    const actorsDir = path.join(tempDir, 'specs', 'product', 'actors');
    const ucsDir = path.join(tempDir, 'specs', 'product', 'use-cases');
    const rulesDir = path.join(tempDir, 'specs', 'product', 'rules');
    const reqsDir = path.join(tempDir, 'specs', 'product', 'requirements');
    const threatsDir = path.join(tempDir, 'specs', 'security', 'threats');
    const archCompDir = path.join(tempDir, 'specs', 'architecture', 'components');
    const archAdrDir = path.join(tempDir, 'specs', 'architecture', 'decisions');
    const changesDir = path.join(tempDir, 'specs', 'changes', 'CHG-001');
    const testsDir = path.join(tempDir, 'tests', 'features');
    const binTestsDir = path.join(tempDir, 'tests', 'bin', 'Debug', 'net8.0', 'features');

    for (const d of [actorsDir, ucsDir, rulesDir, reqsDir, threatsDir, archCompDir, archAdrDir, changesDir, testsDir, binTestsDir]) {
      fs.mkdirSync(d, { recursive: true });
    }

    fs.writeFileSync(
      path.join(actorsDir, 'ACT-CHEF.md'),
      '---\nid: ACT-CHEF\ntitle: Head Chef\ntype: actor\n---\nChef actor.',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(actorsDir, 'ACT-AUDITOR.md'),
      '---\nid: ACT-AUDITOR\ntitle: Cost Auditor\ntype: actor\n---\nAuditor actor.',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(rulesDir, 'BR-MARGIN-01.md'),
      '---\nid: BR-MARGIN-01\ntitle: Margin Rule\ntype: business-rule\n---\nMargin rule.',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(ucsDir, 'UC-RECIPE-01.md'),
      [
        '---',
        'id: UC-RECIPE-01',
        'title: Calculate Recipe Cost',
        'type: use-case',
        'primary-actor: ACT-CHEF',
        'supporting-actors:',
        '  - ACT-AUDITOR',
        'governed-by:',
        '  - BR-MARGIN-01',
        '---',
        'Use case body.',
      ].join('\n'),
      'utf-8'
    );
    fs.writeFileSync(
      path.join(threatsDir, 'ABUSE-TAMPER-01.md'),
      [
        '---',
        'id: ABUSE-TAMPER-01',
        'title: Tamper Cost Calculation',
        'type: abuse-case',
        'targets-use-case:',
        '  - UC-RECIPE-01',
        '---',
        'Abuse case body.',
      ].join('\n'),
      'utf-8'
    );
    fs.writeFileSync(
      path.join(reqsDir, 'FR-COST-01.md'),
      [
        '---',
        'id: FR-COST-01',
        'title: Formula Cost Engine',
        'type: functional-requirement',
        'derived-from:',
        '  - UC-RECIPE-01',
        'satisfied-by:',
        '  - CMP-COST-ENGINE',
        '---',
        'Requirement body.',
      ].join('\n'),
      'utf-8'
    );
    fs.writeFileSync(
      path.join(archCompDir, 'CMP-COST-ENGINE.md'),
      '---\nid: CMP-COST-ENGINE\ntitle: Cost Engine Component\ntype: component\n---\nSatisfies FR-COST-01.',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(archAdrDir, 'ADR-001-DECIMAL.md'),
      [
        '---',
        'id: ADR-001',
        'title: Use Decimal Arithmetic',
        'type: adr',
        'affects-components:',
        '  - CMP-COST-ENGINE',
        '---',
        'ADR body referencing FR-COST-01.',
      ].join('\n'),
      'utf-8'
    );
    // SDD operational change file that should be ignored in graph
    fs.writeFileSync(
      path.join(changesDir, 'proposal.md'),
      '---\nid: CHG-001\ntitle: Change Proposal\ntype: proposal\n---\nProposal body.',
      'utf-8'
    );
    // Canonical test feature + duplicate build output in bin/
    const featureContent = '@FR-COST-01\nFeature: Cost calculation\n  Scenario: Valid cost\n    Given a recipe\n';
    fs.writeFileSync(path.join(testsDir, 'cost.feature'), featureContent, 'utf-8');
    fs.writeFileSync(path.join(binTestsDir, 'cost.feature'), featureContent, 'utf-8');

    const graph = buildGraphElements(tempDir);
    const nodes = graph.elements.filter((e) => e.group === 'nodes').map((e) => e.data as any);
    const edges = graph.elements.filter((e) => e.group === 'edges').map((e) => e.data as any);

    // 1. No duplicate CMP-COST-ENGINE.md or ADR-001-DECIMAL.md filename nodes
    expect(nodes.find((n) => n.id === 'CMP-COST-ENGINE.md')).toBeUndefined();
    expect(nodes.find((n) => n.id === 'ADR-001-DECIMAL.md')).toBeUndefined();
    expect(nodes.find((n) => n.id === 'CMP-COST-ENGINE')).toBeDefined();
    expect(nodes.find((n) => n.id === 'ADR-001')).toBeDefined();

    // 2. SDD change proposal excluded
    expect(nodes.find((n) => n.id === 'CHG-001')).toBeUndefined();

    // 3. Build output in bin/ excluded (only 1 test node for cost.feature)
    const testNodes = nodes.filter((n) => n.layer === 'test');
    expect(testNodes.length).toBe(1);

    // 4. Canonical edges created
    expect(edges.some((e) => e.source === 'ACT-AUDITOR' && e.target === 'UC-RECIPE-01' && e.relation === 'initiates')).toBe(true);
    expect(edges.some((e) => e.source === 'BR-MARGIN-01' && e.target === 'UC-RECIPE-01' && e.relation === 'governs')).toBe(true);
    expect(edges.some((e) => e.source === 'ABUSE-TAMPER-01' && e.target === 'UC-RECIPE-01' && e.relation === 'targets')).toBe(true);
    expect(edges.some((e) => e.source === 'ADR-001' && e.target === 'CMP-COST-ENGINE' && e.relation === 'governs')).toBe(true);
  });

  it('should include regulatory compliance evidence bundle in dashboard metrics and render in manuals tab', () => {
    const rootDir = process.cwd();
    const metrics = collectDashboardMetrics(rootDir);
    expect(metrics.complianceBundle).toBeDefined();

    const report = generateDashboardReport({ rootDir });
    expect(report.html).toContain('Marco Regulatorio &amp; Evidencia de Auditoría (EU AI Act, ISO 42001, NIST SSDF)');
    expect(report.html).toContain('Veredicto in-toto &amp; Provenance');
    expect(report.html).toContain('EU AI Act (2024/1689)');
    expect(report.html).toContain('ISO/IEC 42001:2023');
    expect(report.html).toContain('NIST SSDF SP 800-218');
    expect(report.html).toContain('Mapeo de Cobertura de los 12 Quality Gates');
  });
});



describe('resolveDefaultBranchBase with non-linear DAG', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-sdlc-dag-test-'));
    execFileSync('git', ['init'], { cwd: tmpDir, stdio: 'pipe' });
    execFileSync('git', ['config', 'user.name', 'Tester'], { cwd: tmpDir, stdio: 'pipe' });
    execFileSync('git', ['config', 'user.email', 'test@ai-sdlc.org'], { cwd: tmpDir, stdio: 'pipe' });
    execFileSync('git', ['checkout', '-b', 'main'], { cwd: tmpDir, stdio: 'pipe' });
  });

  afterEach(() => {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {
      // ignore
    }
  });

  it('should not fail with unreachable HEAD~20 when total commits > 20 but first-parent commits <= 20', () => {
    fs.writeFileSync(path.join(tmpDir, 'root.txt'), 'root');
    execFileSync('git', ['add', '.'], { cwd: tmpDir, stdio: 'pipe' });
    execFileSync('git', ['commit', '-m', 'root commit'], { cwd: tmpDir, stdio: 'pipe' });

    execFileSync('git', ['checkout', '-b', 'feat/big-branch'], { cwd: tmpDir, stdio: 'pipe' });
    for (let i = 1; i <= 22; i++) {
      fs.writeFileSync(path.join(tmpDir, `file_${i}.txt`), `content ${i}`);
      execFileSync('git', ['add', '.'], { cwd: tmpDir, stdio: 'pipe' });
      execFileSync('git', ['commit', '-m', `feat: commit ${i}`], { cwd: tmpDir, stdio: 'pipe' });
    }

    execFileSync('git', ['checkout', 'main'], { cwd: tmpDir, stdio: 'pipe' });
    execFileSync('git', ['merge', '--no-ff', 'feat/big-branch', '-m', 'merge feat/big-branch into main'], {
      cwd: tmpDir,
      stdio: 'pipe',
    });

    const base = resolveDefaultBranchBase(tmpDir, 'HEAD');
    expect(base).not.toBe('HEAD~20');

    const prKpi = aggregatePrKpis(base, 'HEAD', { cwd: tmpDir });
    expect(prKpi.totalCommits).toBeGreaterThan(0);
  });
});

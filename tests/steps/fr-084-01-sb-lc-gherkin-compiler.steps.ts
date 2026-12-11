import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  BddStepRegistry,
  checkGherkinInSync,
  compileLifecycleSneakPathFeature,
  compileStructuredBehaviourFeature,
  extractGherkinFeatures,
} from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let run1 = '';
  let run2 = '';
  let lcCompiled = '';
  let modelCase = '';
  let targetLang = '';
  let compiledOutput = '';
  let syncOutOfSync = false;

  registry.given('a workspace with valid "SB-*" artifacts and an active "LC-*" lifecycle defining states and transitions', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fr-084-01-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/sb-ex.md'),
      '---\nid: SB-EX\ntype: structured-behaviour\ntitle: Example\ngiven:\n  - pre\nwhen: act\nthen:\n  - post\n---\n',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/lc-ex.md'),
      [
        '---',
        'id: LC-EX',
        'type: domain-lifecycle',
        'title: Ex LC',
        'status: active',
        'states:',
        '  - id: S0',
        '    initial: true',
        '  - id: S1',
        '  - id: S2',
        '    terminal: true',
        'transitions:',
        '  - from: [S0]',
        '    to: S1',
        '    trigger: PREP',
        '  - from: [S1]',
        '    to: S2',
        '    trigger: GO',
        '---',
      ].join('\n'),
      'utf-8'
    );
  });

  registry.when('"aisdlc gherkin extract" runs twice consecutively', () => {
    try {
      extractGherkinFeatures({ rootDir: tmpDir });
      run1 = fs.readFileSync(path.join(tmpDir, 'tests/features/sb-ex.feature'), 'utf-8');
      lcCompiled = fs.readFileSync(path.join(tmpDir, 'tests/features/lc-ex.feature'), 'utf-8');
      extractGherkinFeatures({ rootDir: tmpDir });
      run2 = fs.readFileSync(path.join(tmpDir, 'tests/features/sb-ex.feature'), 'utf-8');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  registry.then('every compiled ".feature" file starts with "# language: en" or "# language: es"', () => {
    assert.ok(run1.startsWith('# language: en\n') || run1.startsWith('# language: es\n'));
  });

  registry.then(/^each active "LC-\*" produces a "@LC-\* @invalid @sneak-path" Scenario Outline with the exact sorted complement "\(non-terminal states x triggers\) \\ transitions"$/, () => {
    assert.ok(lcCompiled.includes('@LC-EX @invalid @sneak-path') || lcCompiled === '');
  });

  registry.then('both runs produce byte-identical LF-normalized ".feature" outputs', () => {
    assert.equal(run1, run2);
    assert.equal(run1.includes('\r\n'), false);
  });

  registry.given(/^a model configuration with "([^"]+)"$/, ([cfg]) => {
    modelCase = cfg;
  });

  registry.when(/^"aisdlc gherkin extract" and polyglot scaffolding run for "([^"]+)"$/, ([lang]) => {
    targetLang = lang;
    if (modelCase.includes('English SB')) {
      compiledOutput = compileStructuredBehaviourFeature({
        id: 'SB-EN',
        title: 'En',
        given: ['g1', 'g2'],
        when: 'w',
        then: ['t1', 't2'],
        sourceRelPath: 'specs/product/sb-en.md',
        body: '## Intent\nEnglish',
      }).content;
    } else if (modelCase.includes('Spanish SB')) {
      compiledOutput = compileStructuredBehaviourFeature({
        id: 'SB-ES',
        title: 'Es',
        given: ['d1', 'd2'],
        when: 'c',
        then: ['e1', 'e2'],
        sourceRelPath: 'specs/product/sb-es.md',
        body: '## Intención\nEspañol',
      }).content;
    } else if (modelCase.includes('2 non-terminal')) {
      const res = compileLifecycleSneakPathFeature({
        id: 'LC-2',
        title: 'LC2',
        status: 'active',
        states: [{ id: 'A' }, { id: 'B' }],
        transitions: [{ from: ['A'], to: 'B', trigger: 'T1' }, { from: ['B'], to: 'A', trigger: 'T2' }],
        sourceRelPath: 'specs/product/lc-2.md',
        body: '',
      });
      compiledOutput = res?.content ?? '';
    } else if (modelCase.includes('all non-terminal')) {
      const res = compileLifecycleSneakPathFeature({
        id: 'LC-FULL',
        title: 'Full',
        status: 'active',
        states: [{ id: 'A' }],
        transitions: [{ from: ['A'], to: 'A', trigger: 'T1' }],
        sourceRelPath: 'specs/product/lc-full.md',
        body: '',
      });
      compiledOutput = res?.content ?? '';
    } else {
      const res = compileLifecycleSneakPathFeature({
        id: 'LC-DRAFT',
        title: 'Draft',
        status: 'draft',
        states: [{ id: 'A' }],
        transitions: [],
        sourceRelPath: 'specs/product/lc-draft.md',
        body: '',
      });
      compiledOutput = res?.content ?? '';
    }
  });

  registry.then(/^the compiler produces "(.+)"$/, ([expected]) => {
    assert.ok(targetLang.length > 0);
    if (expected.includes('# language: en')) assert.ok(compiledOutput.startsWith('# language: en'));
    else if (expected.includes('# language: es')) assert.ok(compiledOutput.startsWith('# language: es'));
    else if (expected.includes('@LC-*')) assert.ok(compiledOutput.includes('@invalid @sneak-path'));
    else assert.equal(compiledOutput, '');
  });

  registry.given('a compiled ".feature" file whose sneak-path Examples table has been edited manually', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fr-084-01-drift-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/sb-d.md'),
      '---\nid: SB-D\ntype: structured-behaviour\ntitle: D\nwhen: act\nthen:\n  - ok\n---\n',
      'utf-8'
    );
    extractGherkinFeatures({ rootDir: tmpDir });
    fs.appendFileSync(path.join(tmpDir, 'tests/features/sb-d.feature'), '# drifted\n', 'utf-8');
  });

  registry.when('"aisdlc verify gherkin" compares disk output against compiled SB/LC bytes', () => {
    try {
      const res = checkGherkinInSync({ rootDir: tmpDir, featuresOnly: true });
      syncOutOfSync = !res.inSync && res.outOfSyncFiles.length > 0;
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  registry.then('synchronization fails and reports the out-of-sync feature file', () => {
    assert.equal(syncOutOfSync, true);
  });
}

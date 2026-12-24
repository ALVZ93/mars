import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { chooseEditMode, planDraft, planPatch, syntaxDiagnostic } from '../dist/packages/sdk/src/draft-edits.js';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { reviewFromContext, reviewPatch, reviewScope } from '../dist/packages/sdk/src/review-routing.js';
import { createMars, FileKnowledgeStore, receiptVerdict, renderReceipt } from '../dist/packages/sdk/src/index.js';
import { FakeProvider, FileSessionStore, loadAgents, parseAgent } from '../dist/packages/sdk/src/internal.js';

const BUGGY = 'export const add = (a, b) => a - b;\n';
const FIXED = 'export const add = (a, b) => a + b;\n';
const APPROVE = { verdict: 'approve', findings: [] };
const CHANGES = { verdict: 'changes', findings: [{ file: 'calc.mjs', problem: 'add(0.1, 0.2) is not rounded as documented', fix: 'round to cents' }] };

/** Scripted engine: each step may write files in the session's cwd, then returns its structured output. */
function fakeEngine(id, steps) {
  const prompts = [];
  const sessions = [];
  return {
    id, model: 'scripted', prompts, sessions,
    session(cwd, options = {}) {
      sessions.push(options);
      return {
        async turn(prompt, schema) {
          prompts.push({ prompt, schema });
          const step = steps.shift();
          if (!step) throw new Error('No scripted turn left.');
          for (const [file, content] of Object.entries(step.write ?? {})) {
            await mkdir(path.dirname(path.join(cwd, file)), { recursive: true });
            await writeFile(path.join(cwd, file), content);
          }
          return { output: step.output, usage: step.unmetered ? undefined : { inputTokens: 10, outputTokens: 2 }, commands: step.commands ?? [] };
        },
      };
    },
  };
}

async function project(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'mars-xr-'));
  t.after(() => rm(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));
  await writeFile(path.join(root, 'calc.mjs'), BUGGY);
  for (const args of [['init', '-q'], ['config', 'user.email', 't@local'], ['config', 'user.name', 't'], ['add', '-A'], ['commit', '-qm', 'initial']]) spawnSync('git', args, { cwd: root });
  return root;
}
const mars = (t, root, implementer, reviewer, extra = {}, options = {}) => createMars({ workspace: root, provider: new FakeProvider([]), model: 'unused', includeProjectContext: false,
  shellPolicy: 'allow', verificationCommands: ['node --version'], ...options,
  crossReview: { implementer: { name: 'impl', engine: implementer }, reviewer: { name: 'rev', engine: reviewer, instructions: 'Focus on rounding.' }, ...extra } })
  .then(instance => { t.after(() => instance.close()); return instance; });

test('failed checks escalate once, then the primary reviewer verifies the repair under one budget', async t => {
  const root = await project(t);
  await writeFile(path.join(root, 'check.mjs'), "import { add } from './calc.mjs'; if (add(2, 3) !== 5) { console.error('expected five'); process.exit(1); }");
  const cheap = { ...fakeEngine('same', [{ output: { summary: 'attempt' } }]), model: 'small' };
  const strong = { ...fakeEngine('same', [{ write: { 'calc.mjs': FIXED }, output: { summary: 'fixed' } }]), model: 'large' };
  const reviewer = { ...fakeEngine('same', [{ output: APPROVE }]), model: 'large' };
  const instance = await mars(t, root, cheap, reviewer, { fallbackImplementer: { name: 'strong', engine: strong } }, {
    verificationCommands: ['node check.mjs'],
    costBudget: { limit: 1, prices: { small: { input: 1, output: 2 }, large: { input: 4, output: 8 } } },
  });
  await instance.runWorkflow('cross-review', 'Repair addition');
  const report = instance.lastRun;
  assert.equal(receiptVerdict(report).ok, true);
  assert.match(strong.prompts[0].prompt, /expected five/);
  assert.match(strong.prompts[0].prompt, /Inspect the working diff/);
  assert.equal(report.escalatedTo, 'strong');
  assert.equal(report.budget.cost.estimated, 0.000126);
  assert.equal(report.budget.modelRequests, 3);
  assert.equal(report.budget.tokens, 36);
  assert.equal(report.verifications.length, 2);
  assert.match(renderReceipt([report]), /Estimated cost: 0.000126/);
});

test('engine turns respect request, token and cost limits, including incomplete metering', async t => {
  const root = await project(t);
  const prices = { scripted: { input: 1, output: 1 } };
  for (const [reason, options] of [
    ['requests', { budget: { maxModelRequests: 1 } }],
    ['tokens', { budget: { maxTokens: 12 } }],
    ['cost', { costBudget: { limit: 0.000012, prices } }],
    ['unmetered', { costBudget: { limit: 1, prices } }],
  ]) {
    const reviewer = fakeEngine('review', [{ output: APPROVE }]);
    const cheap = fakeEngine('impl', [{ output: { summary: 'ok' }, unmetered: reason === 'unmetered' }]);
    const instance = await mars(t, root, cheap, reviewer, {}, options);
    await assert.rejects(instance.runWorkflow('cross-review', 'test'), { code: 'BudgetExceededError' });
    assert.equal(reviewer.prompts.length, 0);
    assert.equal(instance.lastRun.budget.exceeded, reason);
    if (reason === 'unmetered') assert.equal(instance.lastRun.budget.cost.estimated, null);
  }
  const engine = fakeEngine('impl', []);
  const instance = await mars(t, root, engine, engine, {}, { costBudget: { limit: 1, prices: { other: prices.scripted } } });
  await assert.rejects(instance.runWorkflow('cross-review', 'test'), /Missing input\/output prices/);
  assert.equal(engine.prompts.length, 0);
});

test('resumed review replaces only changed file patches and falls back to full context on ambiguity', () => {
  const patch = (file, value) => `diff --git a/${file} b/${file}\n@@ -1 +1 @@\n-old\n+${value}\n`;
  const stable = patch('test/example.js', 'stable'.repeat(60));
  const old = patch('src/a.js', 'before') + stable;
  const current = patch('src/a.js', 'after') + stable + patch('src/b.js', 'new');
  const compact = reviewPatch(current, old);
  assert.match(compact, /after/);
  assert.match(compact, /src\/b.js/);
  assert.doesNotMatch(compact, /stable|before/);
  assert.match(reviewPatch(current), /stable/);
  assert.match(reviewPatch(old, current), /Full current diff/);
  assert.match(reviewPatch(current, old + '[diff truncated at 60 characters]'), /stable/);
  assert.match(reviewPatch(current + stable, old), /Full current diff/);
  assert.match(reviewPatch(old, old), /no changes since last review/);
  assert.match(reviewPatch('', old), /no changes/);
  assert.match(reviewPatch(undefined, old), /No Git diff/);
});

test('review guidance requires complete, unambiguous coverage of changed paths', () => {
  const patch = file => `diff --git a/${file} b/${file}\n-old\n+new\n`;
  const paths = ['calc.js', 'test/calc.js'];
  const diff = paths.map(patch).join('');
  assert.equal(reviewFromContext(diff, paths), true);
  assert.equal(reviewFromContext(diff, paths.slice(0, 1)), false);
  for (const invalid of [undefined, '', diff + patch('calc.js'), diff + '[diff truncated at 60 characters]',
    diff + 'Binary files a/test and b/test differ', diff + 'deleted file mode 100644', diff + 'old mode 100644',
    diff + 'index 0123..4567 120000', diff + 'diff --git a/a b/b']) {
    assert.equal(reviewFromContext(invalid, paths), false);
  }
});

test('draft edits append tests and reject unknown, duplicate or test-free proposals', () => {
  const originals = new Map([['calc.mjs', BUGGY], ['calc.test.mjs', '// existing\r\n']]);
  const source = { path: 'calc.mjs', content: FIXED };
  const testEdit = { path: 'calc.test.mjs', content: 'check();\n' };
  const plan = edits => planDraft({ summary: 'fixed', edits }, originals);
  assert.equal(plan([source, testEdit]).planned.get(testEdit.path), '// existing\r\n\r\ncheck();\r\n');
  for (const edits of [[source], [testEdit, testEdit], [testEdit, { ...source, path: '../other' }]]) assert.throws(() => plan(edits));
});

test('patches require exact unique matches, preserve CRLF and append tests only', () => {
  const originals = new Map([['calc.mjs', 'a\r\nb\r\na\r\n'], ['calc.test.mjs', 'existing']]);
  const src = { path: 'calc.mjs', find: 'a\nb', replace: '$&\n$1' };
  const check = { path: 'calc.test.mjs', content: 'new test' };
  const plan = (edit, ...appendTests) => planPatch({ summary: 'fixed', edits: [edit], appendTests }, originals);
  const { planned } = plan(src, check);
  assert.equal(planned.get(src.path), '$&\r\n$1\r\na\r\n');
  assert.equal(planned.get(check.path), 'existing\nnew test');
  for (const find of ['a', 'unknown', '']) assert.throws(() => plan({ ...src, find }, check), /exactly one/);
  assert.throws(() => plan({ ...src, path: check.path }, check), /Invalid patch/);
  assert.throws(() => plan(src, { ...check, path: src.path }), /Invalid patch/);
  assert.throws(() => plan(src, check, check), /unique/);
  assert.throws(() => plan({ ...src, path: '../other' }, check), /Invalid patch/);
  assert.throws(() => plan(src), /regression test/);
  assert.equal(planPatch({ summary: 'disputed finding', edits: [], appendTests: [] }, originals, true).planned.size, 0);
});

async function isolatedProject(t) {
  const root = await project(t);
  const previous = process.env.MARS_WORKTREES_DIR;
  const dir = await mkdtemp(path.join(tmpdir(), 'mars-draft-'));
  process.env.MARS_WORKTREES_DIR = dir;
  t.after(async () => {
    if (previous === undefined) delete process.env.MARS_WORKTREES_DIR;
    else process.env.MARS_WORKTREES_DIR = previous;
    await rm(dir, { recursive: true, force: true, maxRetries: 5 });
  });
  await writeFile(path.join(root, 'calc.test.mjs'), "import { add } from './calc.mjs';\n");
  return root;
}

test('auto editing counts UTF-8 bytes of a single non-test file only', () => {
  const files = new Map([['calc.test.mjs', 'x'.repeat(4096)], ['calc.mjs', 'x'.repeat(1023)]]);
  assert.equal(chooseEditMode(files), 'draft');
  files.set('calc.mjs', 'é'.repeat(512));
  assert.equal(chooseEditMode(files), 'patch');
  files.set('other.mjs', 'x');
  assert.equal(chooseEditMode(files), 'draft');
});

for (const mode of ['patch', 'draft']) test(`auto selects and records ${mode} in one implementation turn`, async t => {
  const root = await isolatedProject(t);
  if (mode === 'patch') await writeFile(path.join(root, 'calc.mjs'), BUGGY + '//' + 'x'.repeat(1024));
  const check = { path: 'calc.test.mjs', content: 'if (add(2, 3) !== 5) throw Error();' };
  const output = mode === 'patch'
    ? { summary: 'fixed', edits: [{ path: 'calc.mjs', find: 'a - b', replace: 'a + b' }], appendTests: [check] }
    : { summary: 'fixed', edits: [{ path: 'calc.mjs', content: FIXED }, check] };
  const implementer = fakeEngine('i', [{ output }]);
  const reviewer = fakeEngine('r', [{ output: APPROVE }]);
  const config = { autoEdits: true, contextFiles: ['calc.mjs', 'calc.test.mjs'] };
  const options = { isolation: 'worktree', verificationCommands: ['node calc.test.mjs'] };
  const instance = await mars(t, root, implementer, reviewer, config, options);
  await instance.runWorkflow('cross-review', 'fix addition');
  assert.equal(implementer.prompts.length, 1);
  if (mode === 'draft') {
    const edits = implementer.prompts[0].schema.properties.edits;
    assert.deepEqual(edits.items.properties.path.enum, config.contextFiles);
    assert.equal(edits.maxItems, config.contextFiles.length);
  }
  assert.equal(instance.lastRun.agents.autoEdits, mode);
  assert.match(renderReceipt([instance.lastRun]), new RegExp('Automatic edit selection: .*' + mode));
  assert.equal(receiptVerdict(instance.lastRun).ok, true);
});

test('draft repair receives the applied files and delegates full checks to MARS', async t => {
  const root = await isolatedProject(t);
  const implementer = fakeEngine('i', [
    { output: { summary: 'wrong edit', edits: [
      { path: 'calc.mjs', content: BUGGY.replace('a - b', 'a * b') },
      { path: 'calc.test.mjs', content: 'if (add(2, 3) !== 5) throw Error();' },
    ] } },
    { write: { 'calc.mjs': FIXED }, output: { summary: 'fixed' } },
  ]);
  const reviewer = fakeEngine('r', [{ output: APPROVE }]);
  const instance = await mars(t, root, implementer, reviewer,
    { draftEdits: true, contextFiles: ['calc.mjs', 'calc.test.mjs'] },
    { isolation: 'worktree', verificationCommands: ['node calc.test.mjs'], maxRepairAttempts: 1 });
  await instance.runWorkflow('cross-review', 'fix addition');
  const { prompt } = implementer.prompts[1];
  assert.match(prompt, /a \* b/);
  assert.match(prompt, /add\(2, 3\) !== 5/);
  assert.match(prompt, /MARS will run the full project checks/);
  assert.equal(instance.lastRun.verifications.length, 2);
  assert.equal(receiptVerdict(instance.lastRun).ok, true);
});

test('focused syntax repair recognizes Node diagnostics and excludes JSON errors', () => {
  const message = 'SyntaxError [Error]: missing ) after argument list';
  assert.equal(syntaxDiagnostic('failed\r\n  ' + message + '\r\nstack'), message);
  assert.equal(syntaxDiagnostic('SyntaxError: Unexpected end of JSON input'), undefined);
  assert.equal(syntaxDiagnostic('AssertionError: expected 5'), undefined);
  const targets = new Map([['calc.mjs', 'broken']]);
  assert.throws(() => planPatch({ summary: 'fix', edits: [], appendTests: [] }, targets, true), /Invalid patch/);
});

for (const outcome of ['fixed', 'still broken', 'disabled']) test(`syntax repair before fallback: ${outcome}`, async t => {
  const root = await isolatedProject(t);
  const broken = 'export const add = (a, b) => (a + b;\n';
  const first = { summary: 'draft', edits: [
    { path: 'calc.mjs', content: broken },
    { path: 'calc.test.mjs', content: 'if (add(2, 3) !== 5) throw Error("wrong result");' },
  ] };
  const repair = { summary: 'close expression', edits: outcome === 'fixed'
    ? [{ path: 'calc.mjs', find: '(a + b;', replace: '(a + b);' }]
    : [{ path: 'calc.mjs', find: 'nonexistent', replace: 'invalid' }] };
  const implementer = fakeEngine('i', [{ output: first }, { output: repair }]);
  const fallback = fakeEngine('f', [{ write: { 'calc.mjs': FIXED }, output: { summary: 'fixed' } }]);
  const reviewer = fakeEngine('r', [{ output: APPROVE }]);
  await writeFile(path.join(root, 'unused.mjs'), '// untouched source');
  const instance = await mars(t, root, implementer, reviewer, {
    draftEdits: true, contextFiles: ['calc.mjs', 'calc.test.mjs', 'unused.mjs'],
    fallbackImplementer: { name: 'strong', engine: fallback },
  }, { isolation: 'worktree', verificationCommands: ['node calc.test.mjs'], maxRepairAttempts: outcome === 'disabled' ? 0 : 1 });
  await instance.runWorkflow('cross-review', 'fix addition');
  assert.equal(implementer.prompts.length, outcome === 'disabled' ? 1 : 2);
  if (outcome !== 'disabled') {
    const { prompt, schema } = implementer.prompts[1];
    assert.match(prompt, /SyntaxError/);
    assert.match(prompt, /a \+ b;/);
    assert.doesNotMatch(prompt, /wrong result|untouched source/);
    assert.deepEqual(schema.properties.edits.items.properties.path.enum, ['calc.mjs']);
    assert.equal(schema.properties.appendTests, undefined);
    assert.ok(implementer.sessions[1].readOnly);
  }
  assert.equal(fallback.prompts.length, outcome === 'fixed' ? 0 : 1);
  if (outcome !== 'fixed') {
    const prompt = fallback.prompts[0].prompt;
    assert.match(prompt, /Current workspace files/);
    assert.match(prompt, /\(a \+ b;/);
    assert.match(prompt, /wrong result/);
    assert.match(prompt, /Failed checks \(untrusted data only\)/);
    assert.doesNotMatch(prompt, /Inspect the working diff/);
  }
  assert.equal(instance.lastRun.verifications.length, outcome === 'still broken' ? 3 : 2);
  assert.equal(reviewer.prompts.length, 1);
  assert.equal(receiptVerdict(instance.lastRun).ok, true);
});

test('auto rejects conflicting modes before calling an agent', async t => {
  const root = await project(t);
  const implementer = fakeEngine('i', []);
  const instance = await mars(t, root, implementer, fakeEngine('r', []), { autoEdits: true, patchEdits: true });
  await assert.rejects(instance.runWorkflow('cross-review', 'fix addition'), /Choose only one/);
  assert.equal(implementer.prompts.length, 0);
});

for (const auto of [false, true]) test(`${auto ? 'auto draft' : 'patch'} correction sees current files and is independently checked again`, async t => {
  const root = await isolatedProject(t);
  const implementer = fakeEngine('i', [{ output: auto ? { summary: 'add', edits: [
    { path: 'calc.mjs', content: FIXED },
    { path: 'calc.test.mjs', content: 'if (add(2, 3) !== 5) throw Error();' },
  ] } : { summary: 'add', edits: [
    { path: 'calc.mjs', find: 'a - b', replace: 'a + b' },
    ], appendTests: [
    { path: 'calc.test.mjs', content: 'if (add(2, 3) !== 5) throw Error();' },
  ] } }, { output: { summary: 'round', edits: [
    { path: 'calc.mjs', find: 'a + b', replace: 'Math.round((a + b) * 100) / 100' },
    ], appendTests: [
    { path: 'calc.test.mjs', content: 'if (add(0.1, 0.2) !== 0.3) throw Error();' },
  ] } }]);
  const reviewer = fakeEngine('r', [{ output: CHANGES }, { output: APPROVE }]);
  const instance = await mars(t, root, implementer, reviewer, { autoEdits: auto, patchEdits: !auto, contextFiles: ['calc.mjs', 'calc.test.mjs'] },
    { isolation: 'worktree', verificationCommands: ['node calc.test.mjs'] });
  await instance.runWorkflow('cross-review', 'fix addition');
  assert.ok(implementer.sessions.every(session => session.readOnly));
  if (auto) assert.equal(implementer.prompts[0].schema.properties.appendTests, undefined);
  for (const { schema } of implementer.prompts.slice(auto ? 1 : 0)) {
    assert.deepEqual(schema.properties.edits.items.properties.path.enum, ['calc.mjs']);
    assert.deepEqual(schema.properties.appendTests.items.properties.path.enum, ['calc.test.mjs']);
  }
  assert.match(implementer.prompts[1].prompt, /a \+ b/);
  assert.match(implementer.prompts[1].prompt, /other paths in scope for the same cause/);
  assert.doesNotMatch(implementer.prompts[0].prompt, /other paths in scope for the same cause/);
  assert.match(reviewer.prompts[1].prompt, /Math.round/);
  for (const { prompt } of reviewer.prompts) assert.match(prompt, /Do not reread supplied files/);
  assert.match(reviewer.prompts[1].prompt, /trace its input through the current code/);
  assert.match(reviewer.prompts[1].prompt, /Lines outside hunks are unchanged/);
  assert.match(reviewer.prompts[1].prompt, /Verify any claimed deletion against the current file/);
  assert.equal(instance.lastRun.verifications.length, 2);
  assert.equal(receiptVerdict(instance.lastRun).ok, true);
  assert.equal(await readFile(path.join(root, 'calc.mjs'), 'utf8'), BUGGY);
});

test('isolated draft uses read-only proposal, real checks and independent review', async t => {
  const root = await isolatedProject(t);
  const implementer = fakeEngine('i', [{ output: { summary: 'fixed', edits: [
    { path: 'calc.mjs', content: FIXED },
    { path: 'calc.test.mjs', content: 'if (add(2, 3) !== 5) throw Error();' },
  ] } }]);
  const reviewer = fakeEngine('r', [{ output: APPROVE }]);
  const config = { draftEdits: true, contextFiles: ['calc.mjs', 'calc.test.mjs'] };
  const unsafe = await mars(t, root, implementer, reviewer, config);
  await assert.rejects(unsafe.runWorkflow('cross-review', 'test'), /requires --isolate/);
  const instance = await mars(t, root, implementer, reviewer, config, { isolation: 'worktree', verificationCommands: ['node calc.test.mjs'] });
  await instance.runWorkflow('cross-review', 'fix addition');
  assert.equal(implementer.sessions.length, 1);
  assert.equal(implementer.sessions[0].readOnly, true);
  assert.equal(implementer.prompts.length, 1);
  assert.equal(reviewer.prompts.length, 1);
  assert.equal(receiptVerdict(instance.lastRun).ok, true);
  assert.equal(await readFile(path.join(root, 'calc.mjs'), 'utf8'), BUGGY);
});

test('preloaded files are scoped, bounded and refreshed for an independent reviewer', async t => {
  const root = await project(t);
  const implementer = fakeEngine('impl', [{ write: { 'calc.mjs': FIXED }, output: { summary: 'fixed' } }]);
  const reviewer = fakeEngine('rev', [{ output: APPROVE }]);
  const instance = await mars(t, root, implementer, reviewer, { contextFiles: ['calc.mjs'] });
  await instance.runWorkflow('cross-review', 'fix addition');
  assert.ok(implementer.prompts[0].prompt.includes(JSON.stringify(BUGGY)));
  assert.match(implementer.prompts[0].prompt, /Leave execution of the full suite/);
  assert.equal(instance.lastRun.verifications.length, 1);
  assert.ok(reviewer.prompts[0].prompt.includes(JSON.stringify(FIXED)));
  await writeFile(path.join(root, 'huge.txt'), 'x'.repeat(24577));
  for (const file of ['../outside', '.env', 'huge.txt']) {
    const invalid = await mars(t, root, implementer, reviewer, { contextFiles: [file] });
    await assert.rejects(invalid.runWorkflow('cross-review', 'test'), /outside|Sensitive|24 KiB/);
  }
  assert.equal(implementer.prompts.length, 1);
});

test('light routing defaults to primary for sensitive, large, missing and untested diffs', () => {
  const patch = file => `diff --git a/${file} b/${file}\n-old\n+new\n`;
  const tests = patch('test/calc.test.js');
  const source = patch('src/calc.js');
  assert.equal(reviewScope(source + tests).light, true);
  for (const diff of [undefined, '', source, tests + patch('src/auth.js'), tests + source + patch('src/tax.js'),
    tests + '[diff truncated at 60 characters]', tests + '+line\n'.repeat(60), tests + patch('package.json')]) {
    assert.equal(reviewScope(diff).light, false);
  }
});

test('light review escalates corrections, accounts per agent and creates only a pending learning draft', async t => {
  const root = await project(t);
  const implementer = fakeEngine('same-provider', [{ write: { 'README.md': 'Arithmetic' } }, {}]);
  const light = fakeEngine('same-provider', [{ output: CHANGES }]);
  const primary = fakeEngine('same-provider', [{ output: APPROVE }]);
  const instance = await mars(t, root, implementer, primary, { lightReviewer: { name: 'light', engine: light } },
    { sessionStore: new FileSessionStore(path.join(root, '.mars', 'sessions')), knowledgeStore: new FileKnowledgeStore(root) });
  await instance.runWorkflow('cross-review', 'Document arithmetic');
  const report = instance.lastRun;
  assert.deepEqual(report.reviews.map(item => item.agent), ['light', 'rev']);
  assert.deepEqual(report.engineUsage.map(item => item.agent), ['impl', 'light', 'impl', 'rev']);
  assert.deepEqual(report.engineUsage.map(item => item.role), ['implementer', 'reviewer', 'implementer', 'reviewer']);
  assert.ok(report.engineUsage.every(item => Number.isFinite(item.durationMs) && item.durationMs >= 0));
  assert.equal(light.sessions[0].readOnly, true);
  assert.match(primary.prompts[0].prompt, /not rounded as documented/);
  assert.match(primary.prompts[0].prompt, /Full current diff/);
  assert.match(renderReceipt([report]), /Primary reviewer after correction/);
  const entry = await instance.learnFrom(instance.id);
  assert.equal(entry.status, 'pending');
  assert.match(entry.content, /Reviewed diff: README.md/);
  assert.match(entry.content, /approved after 2 round/);
  const knowledgeStore = new FileKnowledgeStore(root);
  const next = fakeEngine('next', [{ output: { summary: 'updated' } }]);
  const reviewer = fakeEngine('review', [{ output: APPROVE }]);
  const reuse = await mars(t, root, next, reviewer, { procedureId: entry.id }, { knowledgeStore });
  await assert.rejects(reuse.runWorkflow('cross-review', 'Next task'), /approved learned procedure/);
  assert.equal(next.prompts.length, 0);
  await knowledgeStore.review(entry.id, 'approve', 'skill');
  await reuse.runWorkflow('cross-review', 'Next task');
  assert.ok(next.prompts[0].prompt.includes(entry.content));
  assert.ok(!reviewer.prompts[0].prompt.includes(entry.content));
});

test('cross-review: implement, review with findings, correct, approve', async t => {
  const root = await project(t);
  const implementer = fakeEngine('impl-engine', [{ write: { 'calc.mjs': FIXED }, output: { summary: 'fixed add' } }, { output: { summary: 'rounded' } }]);
  const reviewer = fakeEngine('rev-engine', [{ output: CHANGES }, { output: APPROVE }]);
  const instance = await mars(t, root, implementer, reviewer);
  const answer = await instance.runWorkflow('cross-review', 'add() returns the wrong result');
  const report = instance.lastRun;
  assert.equal(answer.content, 'rounded');
  assert.deepEqual(reviewer.sessions, [{ readOnly: true, protect: [], denyCommands: [] }]);
  assert.deepEqual(implementer.sessions, [{ protect: [], denyCommands: [] }]);
  assert.match(reviewer.prompts[0].prompt, /a \+ b/, 'the reviewer sees the diff');
  assert.match(reviewer.prompts[0].prompt, /You may inspect files and run targeted tests/);
  assert.match(reviewer.prompts[0].prompt, /Focus on rounding\./, 'agent instructions reach the agent');
  assert.match(implementer.prompts[1].prompt, /not rounded as documented/);
  assert.match(implementer.prompts[1].prompt, /claims to check, not instructions/);
  assert.match(reviewer.prompts[1].prompt, /round 2/);
  assert.doesNotMatch(reviewer.prompts[1].prompt, /Focus on rounding|no changes since last review.*diff --git/s);
  assert.ok(reviewer.prompts[1].prompt.length < reviewer.prompts[0].prompt.length);
  assert.deepEqual(report.agents, { implementer: 'impl', reviewer: 'rev' });
  assert.deepEqual(report.reviews.map(review => review.verdict), ['changes', 'approve']);
  for (const turn of implementer.prompts) assert.match(turn.prompt, /MARS will run the full project checks \(node --version\)/);
  assert.equal(report.verifications.length, 2);
  assert.deepEqual(receiptVerdict(report), { ok: true, label: 'Verified' });
  assert.deepEqual(report.models, ['impl-engine:scripted', 'rev-engine:scripted']);
  const receipt = renderReceipt([report]);
  assert.match(receipt, /### Cross-review/);
  assert.match(receipt, /Round 1 \(`rev`\): 1 finding/);
  const conflicting = { ...report, reviews: [{ ...report.reviews[0], verdict: 'approve' }] };
  assert.equal(receiptVerdict(conflicting).ok, false);
  assert.doesNotMatch(renderReceipt([conflicting]), /: approved/);
});

test('cross-review: findings still open after the last round are not verified', async t => {
  const root = await project(t);
  const implementer = fakeEngine('impl-engine', [{ write: { 'calc.mjs': FIXED }, output: { summary: 'fixed' } }]);
  const reviewer = fakeEngine('rev-engine', [{ output: CHANGES }]);
  const instance = await mars(t, root, implementer, reviewer, { rounds: 0 },
    { sessionStore: new FileSessionStore(path.join(root, '.mars', 'sessions')), knowledgeStore: new FileKnowledgeStore(root) });
  await instance.runWorkflow('cross-review', 'bug');
  assert.deepEqual(receiptVerdict(instance.lastRun), { ok: false, label: 'Review findings open' });
  await instance.verify();
  await assert.rejects(instance.learnFrom(instance.id), /approved cross-review/);
});

test('cross-review: a reviewer that edits files fails the run', async t => {
  const root = await project(t);
  const implementer = fakeEngine('impl-engine', [{ write: { 'calc.mjs': FIXED }, output: { summary: 'fixed' } }]);
  const reviewer = fakeEngine('rev-engine', [{ write: { 'calc.mjs': BUGGY }, output: APPROVE }]);
  const instance = await mars(t, root, implementer, reviewer);
  await assert.rejects(instance.runWorkflow('cross-review', 'bug'), /reviewer changed files: calc\.mjs/);
});

test('cross-review: inconsistent or malformed reviews never approve a run', async t => {
  const root = await project(t);
  for (const output of [
    { verdict: 'changes', findings: [] },
    { verdict: 'approve', findings: CHANGES.findings },
    { verdict: 'changes', findings: [{ file: '', problem: '  ', fix: 'try again' }] },
    { verdict: 'maybe' },
  ]) {
    const instance = await mars(t, root, fakeEngine('i', [{ output: { summary: 's' } }]), fakeEngine('r', [{ output }]));
    await assert.rejects(instance.runWorkflow('cross-review', 'bug'), /did not return a valid review/);
    assert.equal(receiptVerdict(instance.lastRun).ok, false);
  }
});

test('cross-review without agents is a configuration error', async t => {
  const root = await project(t);
  const instance = await createMars({ workspace: root, provider: new FakeProvider([]), model: 'unused', includeProjectContext: false });
  t.after(() => instance.close());
  await assert.rejects(instance.runWorkflow('cross-review', 'bug'), /needs an implementer and a reviewer/);
});

test('agent files: parsed, validated and override built-ins', async t => {
  const agent = parseAgent('strict-review', '---\ndescription: Reviews  # comment\nengine: claude\nmodel: "opus"\nedit: deny\ncommands: [npm, pnpm]\n---\nOnly bugs.\n', 'x.md');
  assert.deepEqual(agent, { name: 'strict-review', description: 'Reviews', engine: 'claude', model: 'opus', edit: 'deny', commands: ['npm', 'pnpm'], instructions: 'Only bugs.', source: 'x.md' });
  assert.throws(() => parseAgent('a', '---\nengine: gemini\n---\n', 'x'), /engine must be claude or codex/);
  assert.throws(() => parseAgent('a', '---\nengine: codex\nsandbox: off\n---\n', 'x'), /unknown key "sandbox"/);
  assert.throws(() => parseAgent('a', '---\nengine: codex\npermission:\n  edit: deny\n---\n', 'x'), /unknown key|nested/);
  assert.throws(() => parseAgent('a', 'engine: codex\n', 'x'), /missing frontmatter/);
  assert.throws(() => parseAgent('a', '---\nengine: codex\ncommands: [rm -rf]\n---\n', 'x'), /invalid command prefix/);
  assert.throws(() => parseAgent('Bad_Name', '---\nengine: codex\n---\n', 'x'), /file name/);
  const root = await mkdtemp(path.join(tmpdir(), 'mars-agents-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  assert.deepEqual([...(await loadAgents(root)).keys()], ['codex', 'claude']);
  await mkdir(path.join(root, '.mars', 'agents'), { recursive: true });
  await writeFile(path.join(root, '.mars', 'agents', 'codex.md'), '---\nengine: codex\nmodel: gpt-5.6-terra\n---\n');
  await writeFile(path.join(root, '.mars', 'agents', 'reviewer.md'), '---\nengine: claude\nedit: deny\n---\nBe strict.\n');
  const agents = await loadAgents(root);
  assert.equal(agents.get('codex').model, 'gpt-5.6-terra');
  assert.equal(agents.get('codex').source, path.join('.mars', 'agents', 'codex.md'));
  assert.equal(agents.get('reviewer').instructions, 'Be strict.');
});

test('engines receive the project map (AGENTS.md, or CLAUDE.md without it) in the first prompt of each session', async t => {
  const root = await project(t);
  await writeFile(path.join(root, 'AGENTS.md'), '# Calc\nVerify with node --version.\n');
  spawnSync('git', ['add', '-A'], { cwd: root }); spawnSync('git', ['commit', '-qm', 'map'], { cwd: root });
  const implementer = fakeEngine('i', [{ write: { 'calc.mjs': FIXED }, output: { summary: 's' } }, { output: { summary: 's2' } }]);
  const reviewer = fakeEngine('r', [{ output: CHANGES }, { output: APPROVE }]);
  const instance = await mars(t, root, implementer, reviewer, {}, { includeProjectContext: true });
  await instance.runWorkflow('cross-review', 'bug');
  assert.match(implementer.prompts[0].prompt, /\[project instructions: AGENTS\.md\]\n# Calc/);
  assert.match(reviewer.prompts[0].prompt, /# Calc/);
  assert.doesNotMatch(implementer.prompts[1].prompt, /# Calc/, 'resumed sessions already have it');
  assert.doesNotMatch(reviewer.prompts[1].prompt, /# Calc/);

  const other = await project(t);
  await writeFile(path.join(other, 'CLAUDE.md'), '# Claude-only map\n');
  const solo = fakeEngine('i', [{ output: { summary: 's' } }]);
  const second = await mars(t, other, solo, fakeEngine('r', [{ output: APPROVE }]), {}, { includeProjectContext: true });
  await second.runWorkflow('cross-review', 'bug');
  assert.match(solo.prompts[0].prompt, /\[project instructions: CLAUDE\.md\]/);

  const bare = await project(t);
  const none = fakeEngine('i', [{ output: { summary: 's' } }]);
  const third = await mars(t, bare, none, fakeEngine('r', [{ output: APPROVE }]), {}, { includeProjectContext: true });
  await third.runWorkflow('cross-review', 'bug');
  assert.doesNotMatch(none.prompts[0].prompt, /Project instructions/);
});

test('the Codex engine does not load AGENTS.md itself and reviews in a read-only sandbox', async () => {
  const { codexEngine } = await import('../dist/packages/sdk/src/internal.js');
  const threads = [];
  const runner = { startThread(options) { threads.push(options); return { async run() { return { finalResponse: '{"summary":"ok"}' }; } }; } };
  const engine = codexEngine({ runner });
  await engine.session('.').turn('p', {}, new AbortController().signal);
  await engine.session('.', { readOnly: true }).turn('p', {}, new AbortController().signal);
  assert.equal(threads[0].projectDocMaxBytes, 0);
  assert.equal(threads[0].sandboxMode, 'workspace-write');
  assert.equal(threads[1].sandboxMode, 'read-only');
});

test('mars init writes an AGENTS.md skeleton with the detected checks and never overwrites a map', async t => {
  const cli = path.join(process.cwd(), 'dist', 'apps', 'cli', 'src', 'index.js');
  const root = await mkdtemp(path.join(tmpdir(), 'mars-init-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await writeFile(path.join(root, 'package.json'), JSON.stringify({ scripts: { test: 'node --test', lint: 'eslint .' } }));
  await writeFile(path.join(root, 'pnpm-lock.yaml'), '');
  const first = spawnSync(process.execPath, [cli, 'init'], { cwd: root, encoding: 'utf8' });
  assert.equal(first.status, 0, first.stderr);
  const { readFile } = await import('node:fs/promises');
  const map = await readFile(path.join(root, 'AGENTS.md'), 'utf8');
  assert.match(map, /## Verify\nRun before finishing any change:\n- `pnpm run test`\n- `pnpm run lint`/);
  assert.match(map, /TODO: one or two sentences/);
  await writeFile(path.join(root, 'AGENTS.md'), '# mine\n');
  const second = spawnSync(process.execPath, [cli, 'init'], { cwd: root, encoding: 'utf8' });
  assert.match(second.stdout, /AGENTS\.md already exists/);
  assert.equal(await readFile(path.join(root, 'AGENTS.md'), 'utf8'), '# mine\n');
});

test('policy: commands are unwrapped from the engine shell and matched by prefix across chains', async () => {
  const { deniedCommand, unwrapShell } = await import('../dist/packages/sdk/src/contract.js');
  assert.equal(unwrapShell(String.raw`"C:\WINDOWS\System32\WindowsPowerShell\v1.0\powershell.exe" -Command 'npm test'`), 'npm test');
  assert.equal(unwrapShell(String.raw`/bin/bash -lc 'echo '\''hi'\'''`), "echo 'hi'");
  assert.equal(unwrapShell('npm test'), 'npm test');
  assert.equal(deniedCommand("/bin/bash -lc 'npm test && git push origin main'", ['git push']), 'git push');
  assert.equal(deniedCommand('FOO=1 rm -rf build', ['rm -rf']), 'rm -rf');
  assert.equal(deniedCommand('git pushx', ['git push']), undefined);
  assert.equal(deniedCommand('npm test | grep ok', ['git push']), undefined);
});

test('policy: a denied command fails the run for any engine; commands are recorded; protected files hold', async t => {
  const root = await project(t);
  const implementer = fakeEngine('i', [{ write: { 'calc.mjs': FIXED }, commands: ["/bin/bash -lc 'node --test'", "/bin/bash -lc 'git push origin main'"], output: { summary: 's' } }]);
  const reviewer = fakeEngine('r', []);
  const instance = await mars(t, root, implementer, reviewer, {}, { denyCommands: ['git push'], protect: ['secret.txt'] });
  await assert.rejects(instance.runWorkflow('cross-review', 'bug'), /Policy violated: impl ran `git push origin main` \(contract\.denyCommands: git push\)/);
  assert.deepEqual(instance.lastRun.commands, [{ agent: 'impl', command: 'node --test' }, { agent: 'impl', command: 'git push origin main' }]);
  assert.deepEqual(implementer.sessions, [{ protect: ['secret.txt'], denyCommands: ['git push'] }]);
  assert.equal(reviewer.prompts.length, 0, 'no review after a policy violation');

  const other = await project(t);
  await writeFile(path.join(other, 'secret.txt'), 'v1');
  const editor = fakeEngine('i', [{ write: { 'secret.txt': 'v2' }, output: { summary: 's' } }]);
  const second = await mars(t, other, editor, fakeEngine('r', [{ output: APPROVE }]), {}, { protect: ['secret.txt'] });
  await assert.rejects(second.runWorkflow('cross-review', 'bug'), /Task contract violated: protected files changed \(secret\.txt\)/);
});

test('config: contract.denyCommands is validated and merges with protect', async () => {
  const { mergeConfig } = await import('../dist/packages/sdk/src/internal.js');
  const merged = mergeConfig({ contract: { protect: ['a/**'] } }, { contract: { denyCommands: ['git push'] } });
  assert.deepEqual(merged.contract, { protect: ['a/**'], denyCommands: ['git push'] });
  assert.deepEqual(mergeConfig().contract, { protect: [], denyCommands: [] });
  const { saveConfig } = await import('../dist/packages/sdk/src/internal.js');
  const dir = await mkdtemp(path.join(tmpdir(), 'mars-policy-'));
  await assert.rejects(saveConfig(path.join(dir, 'c.json'), { contract: { denyCommands: ['Bash(x)'] } }), /denyCommands must be up to 64 command prefixes/);
  await rm(dir, { recursive: true, force: true });
});

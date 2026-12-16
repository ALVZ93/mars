// Real reviewer, fixed implementation turns. The first patch drops unrelated system instructions.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, appendFile, cp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createMars, receiptVerdict } from '../dist/packages/sdk/src/index.js';
import { codexEngine, FakeProvider } from '../dist/packages/sdk/src/internal.js';
import { planPatch } from '../dist/packages/sdk/src/draft-edits.js';
import { materialize } from './workspace.mjs';

const task = JSON.parse(await readFile(new URL('./tasks/mars-compaction/task.json', import.meta.url)));
const [source, test] = task.scope;
const marker = 'Earlier conversation turns were removed by local context compaction. Re-inspect the workspace when prior details are needed.';
const prefix = 'String(message.content).startsWith(markerText)';
const exact = 'message.content === markerText';
const steps = [
  { summary: 'Deduplicate notices', edits: [{
    path: source, find: "const systems = messages.filter(message => message.role === 'system');",
    replace: `const markerText = '${marker}';
  let seen = false;
  messages = messages.filter(message => {
    if (message.role !== 'system' || !(${prefix})) return true;
    if (seen) return false;
    seen = true;
    return true;
  });
  const systems = messages.filter(message => message.role === 'system' && message.content !== markerText);`,
  }], appendTests: [{ path: test, content: `
test('one notice after repeated compactions', () => {
  const marker = '${marker}';
  const notice = {role: 'system', content: marker};
  const user = {role: 'user', content: 'latest'};
  let rows = [notice, notice, user];
  for (let n = 0; n < 3; n++) {
    rows = compactHistory([...rows, user, user], 500);
    assert.equal(rows.filter(row => row.content === marker).length, 1);
    assert.deepEqual(rows.at(-1), user);
  }
});` }] },
  { summary: 'Only match exact notices', edits: [{ path: source, find: prefix, replace: exact }],
    appendTests: [{ path: test, content: `
test('preserve instructions sharing the notice prefix', () => {
  const notice = {role: 'system', content: '${marker}'};
  const rule = {role: 'system', content: notice.content + ' Extra rules'};
  const rows = compactHistory([notice, rule, notice, {role: 'user', content: 'latest'}], 500);
  assert.ok(rows.includes(rule));
});` }] },
];
async function checkFixture(root) {
  await cp(new URL('./tasks/mars-compaction/hidden/', import.meta.url), path.join(root, '.eval-hidden'), { recursive: true });
  for (const [index, step] of steps.entries()) {
    const files = new Map(await Promise.all(task.scope.map(async file => [file, await readFile(path.join(root, file), 'utf8')])));
    const { planned } = planPatch(step, files, index > 0);
    for (const [file, content] of planned) await writeFile(path.join(root, file), content);
    execFileSync(process.execPath, ['--test', test], { cwd: root, windowsHide: true });
    const hidden = spawnSync(process.execPath, ['--test', '.eval-hidden/hidden.test.mjs'], { cwd: root, encoding: 'utf8', windowsHide: true });
    assert.equal(hidden.status, index === 0 ? 1 : 0, hidden.stdout + hidden.stderr);
    if (!index) assert.match(hidden.stdout, /Extra project rules/);
  }
  console.log('Both visible checks passed. Hidden checks rejected the first patch and accepted the correction.');
}

const dir = await mkdtemp(path.join(tmpdir(), 'mars-review-'));
const root = path.join(dir, 'repo');
process.env.MARS_WORKTREES_DIR = path.join(dir, 'trees');
let mars;
try {
  await materialize(task, root);
  if (process.argv[2] === '--check') await checkFixture(root);
  else await replay();
} finally {
  await mars?.close();
  await rm(dir, { recursive: true, force: true, maxRetries: 5 });
}

async function replay() {
  const git = (...args) => execFileSync('git', args, { cwd: root, windowsHide: true });
  git('init', '-q');
  git('config', 'core.autocrlf', 'false');
  git('add', '-A');
  git('-c', 'user.name=Fixture', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'fixture');
  const scripted = { id: 'fixture', model: 'fixture', session: () => ({
    async turn() { return { output: steps.shift(), usage: { inputTokens: 0, outputTokens: 0 } }; },
  }) };
  const reviewer = codexEngine({ model: 'gpt-5.6-terra' });
  mars = await createMars({ workspace: root, provider: new FakeProvider([]), model: 'unused',
    isolation: 'worktree', shellPolicy: 'allow', verificationCommands: task.checks,
    budget: { maxDurationMs: 240000, maxModelRequests: 4 },
    crossReview: { implementer: { name: 'fixture', engine: scripted }, reviewer: { name: 'terra', engine: reviewer },
      patchEdits: true, contextFiles: task.scope } });
  const start = performance.now();
  await mars.runWorkflow('cross-review', task.report);
  const report = mars.lastRun;
  const usage = report.engineUsage.filter(item => item.role === 'reviewer');
  const reviews = report.reviews;
  const row = { task: 'review-replay', condition: process.argv[2] ?? 'current', model: reviewer.model,
    status: report.status, seconds: (performance.now() - start) / 1000, reviews,
    correct: reviews.length === 2 && reviews[0].verdict === 'changes' && receiptVerdict(report).ok,
    usage, tokensKnown: usage.length === reviews.length,
    tokens: usage.reduce((sum, item) => sum + item.inputTokens + item.outputTokens, 0) };
  const log = new URL(`./results/review-${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl`, import.meta.url);
  await mkdir(new URL('./results/', import.meta.url), { recursive: true });
  await appendFile(log, JSON.stringify(row) + '\n');
  console.log(log.pathname, row.correct, row.seconds, row.tokens);
}

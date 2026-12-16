// Paid, controlled comparison. Only the malformed first draft is scripted.
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, writeFile, rm, appendFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createMars, receiptVerdict } from '../dist/packages/sdk/src/index.js';
import { codexEngine, FakeProvider } from '../dist/packages/sdk/src/internal.js';

const log = new URL(`./results/syntax-${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl`, import.meta.url);
await mkdir(new URL('./results/', import.meta.url), { recursive: true });
const engine = name => codexEngine({ model: 'gpt-5.6-' + name });
const draft = { summary: 'Include failed attempts in the total', edits: [
  { path: 'cost.mjs', content: 'export const total = rows => rows.reduce((sum, row) => sum + row.cost, 0;\n' },
  { path: 'cost.test.mjs', content: 'assert.equal(total([{ok:true,cost:2},{ok:false,cost:3}]), 5);\n' },
] };
for (const attempts of [0, 1]) {
  const dir = await mkdtemp(path.join(tmpdir(), 'mars-syntax-'));
  const root = path.join(dir, 'repo');
  process.env.MARS_WORKTREES_DIR = path.join(dir, 'trees');
  let mars;
  try {
    await mkdir(root);
    await writeFile(path.join(root, 'cost.mjs'), 'export const total = rows => rows.filter(row => row.ok).reduce((sum, row) => sum + row.cost, 0);\n');
    await writeFile(path.join(root, 'cost.test.mjs'), "import assert from 'node:assert/strict';\nimport {total} from './cost.mjs';\nassert.equal(total([]), 0);\n");
    const git = (...args) => execFileSync('git', args, { cwd: root, windowsHide: true });
    git('init', '-q');
    git('add', '-A');
    git('-c', 'user.name=Fixture', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'fixture');
    const luna = engine('luna');
    let first = true;
    const seeded = { ...luna, session(...args) {
      if (!first) return luna.session(...args);
      first = false;
      return { async turn() { return { output: draft, usage: { inputTokens: 0, cachedInputTokens: 0, outputTokens: 0 } }; } };
    } };
    mars = await createMars({ workspace: root, provider: new FakeProvider([]), model: 'unused',
      isolation: 'worktree', shellPolicy: 'allow', verificationCommands: ['node cost.test.mjs'],
      maxRepairAttempts: attempts, budget: { maxDurationMs: 180000, maxModelRequests: 4 },
      crossReview: { implementer: { name: 'luna', engine: seeded }, fallbackImplementer: { name: 'sol', engine: engine('sol') },
        reviewer: { name: 'terra', engine: engine('terra') }, rounds: 0, draftEdits: true, contextFiles: ['cost.mjs', 'cost.test.mjs'] } });
    const start = performance.now();
    try {
      await mars.runWorkflow('cross-review', 'Sum the numeric cost of all attempts including failures. Add a regression test.');
    } finally {
      const report = mars.lastRun;
      const usage = report?.engineUsage?.slice(1);
      const row = { task: 'syntax-repair', condition: attempts ? 'repair-first' : 'fallback-first',
        model: luna.model, status: report?.status ?? 'missing', seconds: (performance.now() - start) / 1000,
        correct: report ? receiptVerdict(report).ok : false, escalatedTo: report?.escalatedTo,
        tokensKnown: usage?.length === report?.modelRequests - 1, usage,
        tokens: usage?.reduce((sum, item) => sum + item.inputTokens + item.outputTokens, 0) };
      await appendFile(log, JSON.stringify(row) + '\n');
      console.log(log.pathname, row.condition, row.status, row.correct, row.seconds, row.tokens);
    }
  } finally {
    await mars?.close();
    await rm(dir, { recursive: true, force: true, maxRetries: 5 });
  }
}

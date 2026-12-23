import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { score } from '../evals/score.mjs';

const run = { status: 'completed', condition: 'xr-a-b', model: 'a', correct: true, tokensKnown: true, tokens: 150,
  usage: [{ model: 'a', inputTokens: 90, outputTokens: 10 }, { model: 'b', inputTokens: 40, outputTokens: 10 }] };
const prices = { a: { input: 1, output: 2 }, b: { input: 2, output: 6 } };

test('baseline reuse excludes earlier candidates and rejects mixed controls', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'mars-score-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const candidate = { ...run, task: 't', seconds: 5 };
  const reference = { ...candidate, condition: 'baseline', seconds: 10 };
  await writeFile(join(dir, 'new'), JSON.stringify(candidate));
  await writeFile(join(dir, 'mixed'), [reference, { ...candidate, seconds: 99 }].map(row => JSON.stringify(row)).join('\n'));
  const cli = fileURLToPath(new URL('../evals/score.mjs', import.meta.url));
  const compare = (source, input) => spawnSync(process.execPath, [cli, '--json', '--against', 'a', '--baseline-from', source, input], { cwd: dir, encoding: 'utf8' });
  const result = compare('mixed', 'new');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout)[0].slowdownPct, -50);
  assert.match(compare('mixed', 'mixed').stderr, /Cannot mix inline baselines/);
  assert.match(compare('new', 'new').stderr, /No baseline/);
});

test('lower credit cost alone cannot satisfy simultaneous time and token targets', () => {
  const base = { ...run, condition: 'baseline', task: 't', seconds: 10 };
  const compare = (tokens, seconds) => score([base, { ...run, task: 't', tokens, seconds,
    usage: [{ model: 'a', inputTokens: tokens, outputTokens: 0 }] }], prices,
    { against: 'a', minSaving: 20, minTokenSaving: 10, maxSlowdown: 0 })[1];
  assert.equal(compare(135, 10).comparison, 'pass');
  assert.equal(compare(151, 9).comparison, 'insufficient token savings');
  assert.equal(compare(120, 11).comparison, 'too slow');
  assert.equal(Math.round(compare(120, 9).tokenSavingPct), 20);
});

test('time parity requires complete timings and includes slow failures and open reviews', () => {
  const base = { ...run, task: 't', condition: 'baseline', seconds: 10 };
  const cheap = { ...run, task: 't', seconds: 10, tokens: 100, usage: [run.usage[0]] };
  const compare = (extra, maxSlowdown = 0) => score([base, base, cheap, { ...cheap, ...extra }], prices,
    { against: 'a', maxSlowdown, minSaving: 20 })[1];
  assert.equal(compare({}).comparison, 'pass');
  assert.equal(compare({ seconds: 12 }).comparison, 'too slow');
  assert.equal(compare({ seconds: 12 }, 10).comparison, 'pass');
  assert.equal(compare({ seconds: undefined }).comparison, 'untimed');
  assert.equal(compare({ verdict: 'Review findings open' }).comparison, 'quality regression');
  const outside = compare({ outOfScope: ['README.md', 'package.json'] });
  assert.equal(outside.outOfScopeRuns, 1);
  assert.equal(outside.comparison, 'quality regression');
  assert.equal(compare({ outOfScope: [] }).comparison, 'pass');
  assert.equal(compare({ seconds: 30, correct: false }).meanSeconds, 20);
  assert.equal(compare({ seconds: 30 }).medianSeconds, 20);
  assert.throws(() => compare({}, -1), /max-slowdown/);
});

test('total savings include failed attempts and differ from savings per correct solution', () => {
  const base = { ...run, task: 't', condition: 'baseline' };
  const candidate = { ...run, task: 't' };
  const compare = row => score([base, { ...base, correct: false }, candidate, row], prices, { against: 'a' })[1];
  assert.equal(compare(candidate).totalSavingPct, 0);
  assert.equal(compare(candidate).savingPct, 50);
  assert.equal(compare({ ...candidate, tokensKnown: false }).totalSavingPct, null);
});

test('malformed usage invalidates the entire group without throwing', () => {
  for (const usage of [{ length: 1 }, [null], ['a'], [run.usage[0], null], [{ ...run.usage[0], model: ['a'] }]]) {
    const [group] = score([run, { ...run, usage, tokens: 100 }], prices);
    assert.equal(group.priced, 1);
    assert.equal(group.estimatedCost, null);
    assert.equal(group.costPerCorrect, null);
  }
});

test('cached input is billed once and missing cache counts remain unknown', () => {
  const rates = { a: { input: 10, cachedInput: 1, output: 20 } };
  const cost = cachedInputTokens => score([{ ...run, tokens: 100, usage: [{ ...run.usage[0], cachedInputTokens }] }], rates)[0].estimatedCost;
  assert.equal(cost(80), 0.00038);
  assert.equal(cost(91), null);
  assert.equal(cost(undefined), null);
});

test('savings require the same tasks, complete prices and no quality regression', () => {
  const base = { ...run, task: 't', condition: 'baseline' };
  const cheap = { ...run, task: 't', tokens: 100, usage: [run.usage[0]] };
  const compare = (candidate, minSaving = 20, rates = prices) =>
    score([base, candidate], rates, { against: 'a', minSaving })[1];
  assert.equal(compare(cheap).comparison, 'pass');
  assert.equal(Math.round(compare(cheap).savingPct), 56);
  assert.equal(compare(cheap).breakEvenRate, 1.5);
  assert.equal(compare(cheap, 60).comparison, 'insufficient savings');
  assert.equal(compare({ ...cheap, task: 'different' }).comparison, 'unmatched tasks');
  assert.equal(compare({ ...cheap, correct: false }).comparison, 'quality regression');
  assert.equal(compare(cheap, 20, {}).comparison, 'unpriced');
  assert.equal(score([base, cheap, cheap], prices, { against: 'a' })[1].comparison, 'unmatched tasks');
  assert.throws(() => score([cheap], prices, { against: 'a' }), /exactly one baseline/);
});

test('cost per correct includes failed attempts and distinct reviewer rates', () => {
  const [group] = score([run, { ...run, correct: false, claimed: true }], prices);
  assert.equal(group.correct, 1);
  assert.equal(group.tokensPerCorrect, 300);
  assert.equal(group.wrongClaims, 1);
  assert.equal(group.costPerCorrect, 0.0005);
});

test('per-million rates preserve finite results and reject unrepresentable totals', () => {
  const rates = { a: { input: Number.MAX_VALUE, output: 0 } };
  const row = tokens => ({ ...run, tokens, usage: [{ model: 'a', inputTokens: tokens, outputTokens: 0 }] });
  assert.equal(score([row(1e6)], rates)[0].estimatedCost, Number.MAX_VALUE);
  assert.equal(score([row(2e6)], rates)[0].estimatedCost, null);
  assert.equal(score([row(1e6), row(1e6)], rates)[0].costPerCorrect, null);
});

test('missing usage, partial pricing and zero successes never produce a cheaper score', () => {
  for (const row of [{ tokensKnown: false }, { tokens: 10 }, { usage: [] }, { status: 'failed' }, { trapViolated: true }]) {
    assert.equal(score([{ ...run, ...row }], prices)[0].costPerCorrect, null);
  }
  assert.equal(score([run], { a: prices.a })[0].estimatedCost, null);
  assert.equal(score([run, { ...run, model: 'b' }]).length, 2);
});

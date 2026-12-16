import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { cases } from './cases.mjs';

const models = { 'gpt-5.6-terra': new Map(), 'gpt-5.6-luna': new Map() };
const prices = JSON.parse(await readFile(new URL('../codex-credits-2026-12-13.json', import.meta.url)));
const ids = cases.flatMap(([name]) => [1,2,3,4].map(i => name + '-' + i));
for (const path of process.argv.slice(2)) {
  const lines = (await readFile(path, 'utf8')).trim().split(/\r?\n/);
  for (const line of lines) {
    const row = JSON.parse(line);
    const group = models[row.model];
    assert.ok(group && ids.includes(row.task) && !group.has(row.task), 'Unexpected or duplicate row '+row.task);
    assert.ok(row.status === 'completed' && ['approve','changes'].includes(row.actual), row.task);
    assert.ok(row.tokensKnown && row.usage.length === 1 && row.seconds > 0, row.task);
    const [u] = row.usage;
    const rate = prices[row.model];
    assert.ok(u.model === row.model && u.role === 'reviewer');
    assert.ok([u.inputTokens,u.outputTokens,u.cachedInputTokens].every(v => Number.isSafeInteger(v) && v >= 0));
    assert.ok(u.cachedInputTokens <= u.inputTokens && u.inputTokens + u.outputTokens === row.tokens);
    row.cost = ((u.inputTokens-u.cachedInputTokens)*rate.input + u.cachedInputTokens*rate.cachedInput + u.outputTokens*rate.output)/1e6;
    group.set(row.task, row);
  }
}
const [terra,luna] = Object.values(models);
const pairs = ids.filter(id => terra.has(id) && luna.has(id)).map(id => [terra.get(id),luna.get(id)]);
assert.equal(pairs.length,100,'Supply exactly one run from each reviewer for every case');
for (const [t,l] of pairs) {
  assert.equal(t.expected,l.expected);
  assert.ok(['changes','approve'].includes(t.expected));
  if (t.actual !== l.actual) console.log(t.task, 'expected',t.expected,'Terra',t.actual,'Luna',l.actual);
}
assert.equal(pairs.filter(([t])=>t.expected==='changes').length,50);
const sum = (rows,key) => rows.reduce((a,r)=>a+r[key],0);
function summarize(pick) {
  const runs = pairs.map(([t,l]) => pick(t,l));
  const verdicts = runs.map(run => run.at(-1));
  const rows = runs.flat();
  return {
    calls: rows.length, correct: verdicts.filter(r=>r.actual===r.expected).length,
    misses: verdicts.filter(r=>r.actual==='approve' && r.expected==='changes').length,
    unexpected: verdicts.filter(r=>r.actual==='changes' && r.expected==='approve').length,
    tokens: sum(rows,'tokens'), credits: +sum(rows,'cost').toFixed(6),
    meanSeconds: +(sum(rows,'seconds')/runs.length).toFixed(3),
    cachePct: +(100*sum(rows.map(r=>r.usage[0]),'cachedInputTokens')/sum(rows.map(r=>r.usage[0]),'inputTokens')).toFixed(2)
  };
}
console.table({
  Terra:summarize(t=>[t]), Luna:summarize((t,l)=>[l]),
  // Offline simulation only. Both reviews are charged, with the original timings.
  confirmChanges:summarize((t,l)=>l.actual==='changes' ? [l,t] : [l]),
  confirmApprovals:summarize((t,l)=>l.actual==='approve' ? [l,t] : [l]),
});

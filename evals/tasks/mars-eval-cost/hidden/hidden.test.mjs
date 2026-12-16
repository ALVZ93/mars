import test from 'node:test';
import assert from 'node:assert/strict';
import { collect } from '../src/collect.mjs';
import { score } from '../src/score.mjs';
const a = { model: 'a', inputTokens: 1000000, outputTokens: 0 };
const b = { model: 'b', inputTokens: 0, outputTokens: 1000000 };
const prices = { a: { input: 1, output: 2 }, b: { input: 2, output: 6 } };
const run = { status: 'completed', correct: true, ...collect([a, b]) };
test("reported case", () => assert.equal(score([run, { ...run, status: 'failed' }], prices)[0].costPerCorrect, 14));
test('invalid turns', () => {
  for (const turns of [[], [a, {}], [{ ...a, inputTokens: -1 }], [{ ...b, outputTokens: 1.5 }]]) {
    assert.deepEqual(collect(turns), { usage: [], tokens: null, tokensKnown: false });
  }
});
test('partial coverage', () => {
  assert.equal(score([run, { ...run, tokens: 1 }], prices)[0].estimatedCost, null);
  assert.equal(score([run], { a: prices.a })[0].costPerCorrect, null);
  assert.equal(score([{ ...run, correct: false }], prices)[0].estimatedCost, 7);
  assert.equal(score([{ ...run, correct: false }], prices)[0].costPerCorrect, null);
});

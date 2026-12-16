import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewOutput } from '../src/review.mjs';
import { verified } from '../src/receipt.mjs';
const approved = { verdict: 'approve', findings: [] };
const changes = { verdict: 'changes', findings: [{ problem: 'Incorrect total' }] };
const base = { workflow: 'cross-review', status: 'completed', verificationStatus: 'passed' };

test("reported case", () => assert.throws(() => reviewOutput({ verdict: 'changes', findings: [] }), TypeError));
test('invalid answers', () => {
  for (const answer of [{ ...approved, findings: changes.findings }, { ...changes, findings: [{ problem: ' ' }] }, { verdict: 'maybe', findings: [] }]) {
    assert.throws(() => reviewOutput(answer), TypeError);
  }
  assert.deepEqual(reviewOutput(changes), changes);
});
test('historical reports', () => {
  for (const reviews of [undefined, [], [changes], [approved, changes], [{ ...approved, findings: changes.findings }], [{ verdict: 'approve' }]]) {
    assert.equal(verified({ ...base, reviews }), false);
  }
  assert.equal(verified({ ...base, reviews: [changes, approved] }), true);
  assert.equal(verified({ ...base, workflow: 'build' }), true);
  assert.equal(verified({ ...base, reviews: [approved], verificationStatus: 'failed' }), false);
});

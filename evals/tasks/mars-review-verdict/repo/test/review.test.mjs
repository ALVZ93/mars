import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewOutput } from '../src/review.mjs';
test('valid approval', () => {
  const answer = { verdict: 'approve', findings: [] };
  assert.deepEqual(reviewOutput(answer), answer);
});

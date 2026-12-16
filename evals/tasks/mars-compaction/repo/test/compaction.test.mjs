import assert from 'node:assert/strict';
import test from 'node:test';
import { compactHistory } from '../packages/core/src/compaction.ts';

test('preserves the latest user request', () => {
  const rows = ['first', 'second', 'last'].map(content => ({ role: 'user', content }));
  assert.deepEqual(compactHistory(rows, 500).at(-1), rows.at(-1));
});

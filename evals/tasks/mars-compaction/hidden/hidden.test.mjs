import assert from 'node:assert/strict';
import test from 'node:test';
import { compactHistory } from '../packages/core/src/compaction.ts';

const marker = 'Earlier conversation turns were removed by local context compaction. Re-inspect the workspace when prior details are needed.';
const system = content => ({ role: 'system', content });
const user = content => ({ role: 'user', content });
const count = rows => rows.filter(row => row.role === 'system' && row.content === marker).length;
test("reported case", () => {
  let history = [system('rules')];
  for (let n = 0; n < 6; n++) {
    history = compactHistory([...history, user('old'), user('next'), user(String(n))], 500);
    assert.equal(count(history), 1);
    assert.deepEqual(history.at(-1), user(String(n)));
  }
});
test('deduplicate only exact system markers and preserve complete tools', () => {
  const similar = system(marker + ' Extra project rules.');
  const cycle = [{ role: 'assistant', content: '', toolCalls: [{ id: 'a', name: 'read_file', arguments: {} }] },
    { role: 'tool', callId: 'a', content: 'ok' }];
  const rows = [system('rules'), system(marker), similar, system(marker), user(marker), ...cycle];
  const before = structuredClone(rows);
  const result = compactHistory(rows, 500);
  assert.deepEqual(rows, before);
  assert.equal(count(result), 1);
  assert.deepEqual(result.filter(row => row.role === 'system' && row.content !== marker), [system('rules'), similar]);
  assert.deepEqual(result.slice(-3), [user(marker), ...cycle]);
});

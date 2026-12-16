import test from 'node:test';
import assert from 'node:assert/strict';
import { contextFiles } from '../evals/workspace.mjs';

test('monorepo context selects the named package file and its test without loading unrelated code', () => {
  const files = ['packages/core/src/compaction.ts', 'test/compaction.test.mjs', 'apps/site/index.ts', 'test/render.test.js'];
  assert.deepEqual(contextFiles(files, 'Fix packages/core/src/compaction.ts'), files.slice(0, 2));
});

test('a misleading report cannot narrow a small fixture to the wrong file', () => {
  const files = ['src/format.js', 'src/cache.js', 'test/profile.test.js'];
  assert.deepEqual(contextFiles([...files, '.gitignore'], 'Inspect src/format.js'), files);
});

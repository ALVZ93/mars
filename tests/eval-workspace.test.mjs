import test from 'node:test';
import assert from 'node:assert/strict';
import { contextFiles, crossReviewOptions } from '../evals/workspace.mjs';

test('one repair is opt-in and keeps the selected reviewers, fallback and editing mode', () => {
  const base = 'xr-luna-terra-light-luna-fallback-sol';
  const args = ['--workflow', 'cross-review', '--implementer', 'luna', '--reviewer', 'terra',
    '--light-reviewer', 'luna', '--fallback-implementer', 'sol'];
  assert.deepEqual(crossReviewOptions(base), { args, preload: false });
  for (const mode of ['draft', 'patch', 'auto', 'preload']) {
    const flags = mode === 'preload' ? [] : ['--' + mode + '-edits'];
    const name = base + '-' + mode;
    assert.deepEqual(crossReviewOptions(name), { args: [...args, ...flags], preload: true });
    assert.deepEqual(crossReviewOptions(name + '-repair1'), { args: [...args, '--repair-attempts', '1', ...flags], preload: true });
  }
  assert.equal(crossReviewOptions('baseline'), undefined);
  for (const bad of ['baseline-repair1', base + '-repair1-draft', base + '-repair1-repair1']) {
    assert.throws(() => crossReviewOptions(bad), /Invalid cross-review condition/);
  }
});

test('monorepo context selects the named package file and its test without loading unrelated code', () => {
  const files = ['packages/core/src/compaction.ts', 'test/compaction.test.mjs', 'apps/site/index.ts', 'test/render.test.js'];
  assert.deepEqual(contextFiles(files, 'Fix packages/core/src/compaction.ts'), files.slice(0, 2));
});

test('a misleading report cannot narrow a small fixture to the wrong file', () => {
  const files = ['src/format.js', 'src/cache.js', 'test/profile.test.js'];
  assert.deepEqual(contextFiles([...files, '.gitignore'], 'Inspect src/format.js'), files);
});

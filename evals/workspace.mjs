import { execFileSync } from 'node:child_process';
import { cp, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const revision = '23269a06e3653013582f0bfe4ed054b62f93cfb1';

export async function materialize(task, work) {
  if (task.snapshot === 'mars-source-v1') {
    // Read committed blobs only. Never copy local configuration, dependencies or grading fixtures.
    const git = (args, input) => execFileSync('git', args, { cwd: here, input, windowsHide: true, maxBuffer: 32 * 1024 * 1024 });
    const entries = git(['ls-tree', '-rz', '--full-tree', revision, '--', 'apps', 'packages']).toString().split('\0').filter(Boolean)
      .map(line => /^100(?:644|755) blob ([a-f0-9]+)\t((?:apps|packages)\/[\w./-]+)$/.exec(line));
    if (!entries.length || entries.some(entry => !entry)) throw new Error('Invalid MARS source snapshot');
    let data = git(['cat-file', '--batch'], entries.map(entry => entry[1] + '\n').join(''));
    for (const [, hash, name] of entries) {
      const end = data.indexOf(10);
      const [id, kind, size] = data.subarray(0, end).toString().split(' ');
      if (hash !== id || kind !== 'blob' || !/^\d+$/.test(size)) throw new Error('Invalid Git blob');
      const target = path.join(work, name);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, data.subarray(end + 1, end + 1 + Number(size)));
      data = data.subarray(end + 2 + Number(size));
    }
  } else if (task.snapshot) throw new Error('Unknown source snapshot');
  await cp(path.join(here, 'tasks', task.id, 'repo'), work, { recursive: true });
}

export function crossReviewOptions(condition) {
  const match = /^xr-(\w+)-(\w+)(?:-light-(\w+))?(?:-fallback-(\w+))?(?:-(preload|draft|patch|auto))?(-repair1)?$/.exec(condition);
  if (!match) {
    if (condition.startsWith('xr-') || /-(preload|draft|patch|auto|repair1)$/.test(condition)) {
      throw new Error('Invalid cross-review condition: ' + condition);
    }
    return undefined;
  }
  const [, implementer, reviewer, light, fallback, mode, repair] = match;
  const args = ['--workflow', 'cross-review', '--implementer', implementer, '--reviewer', reviewer];
  if (light) args.push('--light-reviewer', light);
  if (fallback) args.push('--fallback-implementer', fallback);
  if (repair) args.push('--repair-attempts', '1');
  if (mode && mode !== 'preload') args.push('--' + mode + '-edits');
  return { args, preload: Boolean(mode) };
}

export function contextFiles(tracked, report) {
  // Keep the entire small fixture available even if the report blames the wrong module.
  const fixture = tracked.filter(file => /^(README\.md|package\.json|(?:src|tests?)\/[\w./-]+\.[cm]?[jt]s)$/.test(file));
  const mentioned = tracked.filter(file => /\.[cm]?[jt]s$/.test(file) && report.includes(file));
  if (mentioned.every(file => fixture.includes(file))) return fixture;
  const names = new Set(mentioned.map(file => path.basename(file).split('.')[0]));
  return tracked.filter(file => mentioned.includes(file)
    || (/\.(?:test|spec)\.[cm]?[jt]s$/.test(file) && names.has(path.basename(file).split('.')[0])));
}

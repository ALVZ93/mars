import { spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, mkdtemp, realpath, rm, rmdir, symlink, unlink } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import { MarsError } from '../../core/src/index.js';

export interface IsolatedWorkspace {
  id: string;
  /** Canonical root of the user's workspace; never written by an isolated run. */
  source: string;
  /** Detached worktree directory where tools, shell and checks run. */
  root: string;
  /** Snapshot of the source tree (including uncommitted, non-ignored files) the run started from. */
  base: string;
}

export interface IsolatedRun {
  id: string;
  base: string;
  result?: string;
  root: string;
  exists: boolean;
  createdAt?: string;
}

export interface IsolationOptions {
  /** Link the source `node_modules` into the worktree so checks can run. Default true. */
  linkDependencies?: boolean;
}

export interface IsolatedResult { base: string; result: string; files: string[] }

const RUN_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const DEPENDENCY_DIRS = ['node_modules'];
// Never captured from the working tree; tracked entries are restored from the parent commit.
const EXCLUDE = ['.mars', 'node_modules', ':(glob)**/.mars/**', ':(glob)**/node_modules/**'];

interface GitResult { code: number; stdout: string; stderr: string }

function gitEnvironment(extra: Record<string, string> = {}): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  for (const [key, value] of Object.entries(process.env)) if (!/^GIT_/i.test(key)) env[key] = value;
  return { ...env, GIT_TERMINAL_PROMPT: '0', GIT_AUTHOR_NAME: 'MARS', GIT_AUTHOR_EMAIL: 'mars@localhost', GIT_COMMITTER_NAME: 'MARS', GIT_COMMITTER_EMAIL: 'mars@localhost', ...extra };
}

// Private, empty hooks directory outside any repository: nothing the agent writes can become a hook.
let noHooks: Promise<string> | undefined;
const hooksDirectory = () => noHooks ??= mkdtemp(path.join(tmpdir(), 'mars-no-hooks-'));

/** Runs git without a shell. Hooks, fsmonitor and diff/apply settings from config never affect MARS-owned operations. */
async function git(cwd: string, args: string[], options: { env?: Record<string, string>; input?: string; allowFailure?: boolean } = {}): Promise<GitResult> {
  const safeArgs = ['-c', `core.hooksPath=${await hooksDirectory()}`, '-c', 'core.fsmonitor=false', '-c', 'core.autocrlf=false',
    '-c', 'diff.noprefix=false', '-c', 'diff.mnemonicPrefix=false', '-c', 'diff.relative=false', '-c', 'apply.whitespace=nowarn', ...args];
  return new Promise((resolve, reject) => {
    const child = spawn('git', safeArgs, { cwd, env: gitEnvironment(options.env), windowsHide: true, stdio: [options.input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout!.setEncoding('utf8').on('data', chunk => { stdout += chunk; });
    child.stderr!.setEncoding('utf8').on('data', chunk => { stderr += chunk; });
    child.on('error', () => reject(new MarsError('ConfigurationError', 'Git is required for isolated runs.')));
    child.on('close', code => {
      const result = { code: code ?? 1, stdout, stderr };
      if (result.code !== 0 && !options.allowFailure) reject(new MarsError('ToolExecutionError', `git ${args[0]} failed: ${stderr.trim().split('\n').at(-1) ?? 'unknown error'}`));
      else resolve(result);
    });
    if (options.input !== undefined) child.stdin!.end(options.input);
  });
}

function validId(id: string): string {
  if (!RUN_ID.test(id)) throw new MarsError('ConfigurationError', 'Invalid isolated run ID.');
  return id;
}

async function exists(file: string): Promise<boolean> {
  try { await lstat(file); return true; } catch { return false; }
}

async function repository(source: string): Promise<{ top: string; common: string }> {
  const inside = await git(source, ['rev-parse', '--is-inside-work-tree'], { allowFailure: true });
  if (inside.code !== 0 || inside.stdout.trim() !== 'true') throw new MarsError('ConfigurationError', 'Isolated runs require a Git repository.');
  const head = await git(source, ['rev-parse', '--verify', '--quiet', 'HEAD'], { allowFailure: true });
  if (head.code !== 0) throw new MarsError('ConfigurationError', 'Isolated runs require at least one commit.');
  const top = (await git(source, ['rev-parse', '--show-toplevel'])).stdout.trim();
  const common = path.resolve(source, (await git(source, ['rev-parse', '--git-common-dir'])).stdout.trim());
  // Git, the CLI and the SDK can spell the same temp path differently on macOS and Windows.
  return { top: await realpath(top), common: await realpath(common) };
}

/** Preconditions to start or resume a run; listing, diffing and discarding stay available regardless. */
async function assertIsolatable(top: string): Promise<void> {
  // GIT_ATTR_SOURCE (2.40) keeps agent-written .gitattributes from activating clean filters.
  const version = (await git(top, ['--version'])).stdout.match(/(\d+)\.(\d+)/);
  if (!version || Number(version[1]) < 2 || (Number(version[1]) === 2 && Number(version[2]) < 40)) throw new MarsError('ConfigurationError', 'Isolated runs require Git 2.40 or later.');
  // Submodule contents are neither snapshotted nor checked out; refuse instead of running on a different tree.
  if (/^160000 /m.test((await git(top, ['ls-files', '--stage'])).stdout)) throw new MarsError('ConfigurationError', 'Isolated runs do not support repositories with submodules yet.');
}

function marsDir(common: string): string { return path.join(common, 'mars'); }
/**
 * Worktrees live in the user's data directory, one folder per repository, not under `.git`: agent CLIs used as
 * engines (Claude Code, Codex) treat paths inside `.git` as protected and refuse to edit them.
 * MARS_WORKTREES_DIR overrides the location.
 */
function worktreesRoot(): string {
  if (process.env.MARS_WORKTREES_DIR) return path.resolve(process.env.MARS_WORKTREES_DIR);
  const home = process.env.USERPROFILE ?? process.env.HOME ?? homedir();
  const data = process.platform === 'win32' ? process.env.LOCALAPPDATA ?? path.join(home, 'AppData', 'Local') : process.env.XDG_DATA_HOME ?? path.join(home, '.local', 'share');
  return path.join(data, 'mars', 'worktrees');
}
/** Where run `id` is checked out; runs created before the move keep their worktree under `.git/mars/worktrees`. */
async function worktreePath(common: string, id: string): Promise<string> {
  const legacy = path.join(marsDir(common), 'worktrees', id);
  if (await exists(legacy)) return legacy;
  const repo = createHash('sha256').update(path.resolve(common).toLowerCase()).digest('hex').slice(0, 16);
  return path.join(worktreesRoot(), repo, id);
}
function ref(id: string, kind: 'base' | 'result'): string { return `refs/mars/runs/${id}/${kind}`; }

async function resolveRef(cwd: string, name: string): Promise<string | undefined> {
  const result = await git(cwd, ['rev-parse', '--verify', '--quiet', `${name}^{commit}`], { allowFailure: true });
  return result.code === 0 ? result.stdout.trim() : undefined;
}

/** Commits the current tree of `cwd` on top of `parent` without touching the user's index, stash or branches. */
async function snapshot(cwd: string, common: string, parent: string, message: string, attributesFrom?: string): Promise<string> {
  await mkdir(marsDir(common), { recursive: true });
  const index = path.join(marsDir(common), `index-${randomUUID()}`);
  // For agent-written trees, attributes (and so clean filters) come from the trusted base, never from the worktree.
  const env = { GIT_INDEX_FILE: index, ...(attributesFrom ? { GIT_ATTR_SOURCE: attributesFrom } : {}) };
  try {
    await git(cwd, ['read-tree', parent], { env });
    await git(cwd, ['add', '-A', '--', '.'], { env });
    await git(cwd, ['reset', '-q', parent, '--', ...EXCLUDE], { env });
    const tree = (await git(cwd, ['write-tree'], { env })).stdout.trim();
    const parentTree = (await git(cwd, ['rev-parse', `${parent}^{tree}`])).stdout.trim();
    if (tree === parentTree) return parent;
    return (await git(cwd, ['commit-tree', tree, '-p', parent, '-m', message])).stdout.trim();
  } finally { await rm(index, { force: true }); }
}

async function linkDependencies(source: string, root: string): Promise<void> {
  for (const name of DEPENDENCY_DIRS) {
    const from = path.join(source, name);
    const to = path.join(root, name);
    try { if (!(await lstat(from)).isDirectory()) continue; } catch { continue; }
    if (await exists(to)) continue;
    await symlink(from, to, process.platform === 'win32' ? 'junction' : 'dir');
  }
}

async function unlinkDependencies(root: string): Promise<void> {
  for (const name of DEPENDENCY_DIRS) {
    const target = path.join(root, name);
    try {
      if (!(await lstat(target)).isSymbolicLink()) continue;
      // Remove only the link; never recurse into the user's real dependency directory.
      try { await unlink(target); } catch { await rmdir(target); }
    } catch { /* absent */ }
  }
}

/** Creates (or reopens) the isolated worktree for run `id`. */
export async function openIsolatedWorkspace(source: string, id: string, options: IsolationOptions = {}): Promise<IsolatedWorkspace> {
  validId(id);
  const { top, common } = await repository(source);
  await assertIsolatable(top);
  source = await realpath(source);
  const relative = path.relative(top, source);
  if (relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) {
    throw new MarsError('ConfigurationError', 'Workspace must be inside the repository.');
  }
  const worktree = await worktreePath(common, id);
  let base = await resolveRef(top, ref(id, 'base'));
  if (!base) {
    const head = (await git(top, ['rev-parse', 'HEAD'])).stdout.trim();
    base = await snapshot(top, common, head, `mars: base ${id}`);
    await git(top, ['update-ref', ref(id, 'base'), base]);
  }
  if (!(await exists(worktree))) {
    await mkdir(path.dirname(worktree), { recursive: true });
    await git(top, ['worktree', 'prune']);
    await git(top, ['worktree', 'add', '--detach', worktree, (await resolveRef(top, ref(id, 'result'))) ?? base]);
  }
  const root = path.join(worktree, relative);
  if (options.linkDependencies !== false) await linkDependencies(path.resolve(source), root);
  return { id, source: path.resolve(source), root, base };
}

/** Records the worktree state as `refs/mars/runs/<id>/result`; the diff base..result is only the agent's work. */
export async function captureIsolatedResult(isolated: IsolatedWorkspace): Promise<IsolatedResult> {
  const { common } = await repository(isolated.source);
  const worktree = await worktreePath(common, isolated.id);
  const parent = (await resolveRef(worktree, ref(isolated.id, 'result'))) ?? isolated.base;
  const result = await snapshot(worktree, common, parent, `mars: result ${isolated.id}`, isolated.base);
  await git(worktree, ['update-ref', ref(isolated.id, 'result'), result]);
  return { base: isolated.base, result, files: await changedFiles(worktree, isolated.base, result) };
}

async function changedFiles(cwd: string, base: string, result: string): Promise<string[]> {
  if (base === result) return [];
  return (await git(cwd, ['diff', '--no-ext-diff', '--no-textconv', '--name-only', '--no-renames', base, result])).stdout.split('\n').map(line => line.trim()).filter(Boolean);
}

export async function isolatedRunExists(source: string, id: string): Promise<boolean> {
  if (!RUN_ID.test(id)) return false;
  try { const { top } = await repository(source); return Boolean(await resolveRef(top, ref(id, 'base'))); }
  catch { return false; }
}

export async function listIsolatedRuns(source: string): Promise<IsolatedRun[]> {
  const { top, common } = await repository(source);
  const output = (await git(top, ['for-each-ref', '--format=%(refname)%09%(objectname)%09%(creatordate:iso-strict)', 'refs/mars/runs/'])).stdout;
  const runs = new Map<string, IsolatedRun>();
  for (const line of output.split('\n').filter(Boolean)) {
    const [name, sha, date] = line.split('\t');
    const match = /^refs\/mars\/runs\/(.+)\/(base|result)$/.exec(name ?? '');
    if (!match || !sha) continue;
    const id = match[1]!;
    const run = runs.get(id) ?? { id, base: '', root: await worktreePath(common, id), exists: false };
    if (match[2] === 'base') { run.base = sha; run.createdAt = date; } else run.result = sha;
    runs.set(id, run);
  }
  for (const run of runs.values()) run.exists = await exists(run.root);
  return [...runs.values()].filter(run => run.base).sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
}

async function requireRun(source: string, id: string): Promise<{ top: string; common: string; base: string; result: string }> {
  validId(id);
  const repo = await repository(source);
  const base = await resolveRef(repo.top, ref(id, 'base'));
  if (!base) throw new MarsError('ConfigurationError', `Isolated run not found: ${id}`);
  return { ...repo, base, result: (await resolveRef(repo.top, ref(id, 'result'))) ?? base };
}

export async function isolatedDiff(source: string, id: string, options: { stat?: boolean } = {}): Promise<string> {
  const run = await requireRun(source, id);
  return (await git(run.top, ['diff', '--no-ext-diff', '--no-textconv', '--no-color', ...(options.stat ? ['--stat'] : ['--binary']), run.base, run.result])).stdout;
}

/** Applies the agent's diff to the user's working tree only (never the index). Changes nothing unless it applies cleanly. */
export async function applyIsolatedRun(source: string, id: string): Promise<string[]> {
  const run = await requireRun(source, id);
  const files = await changedFiles(run.top, run.base, run.result);
  if (!files.length) return [];
  const patch = (await git(run.top, ['diff', '--no-ext-diff', '--no-textconv', '--binary', '--no-color', '--src-prefix=a/', '--dst-prefix=b/', run.base, run.result])).stdout;
  const check = await git(run.top, ['apply', '--check', '-p1', '-'], { input: patch, allowFailure: true });
  if (check.code !== 0) throw new MarsError('ToolExecutionError', `The run no longer applies cleanly; nothing was changed. Inspect it with mars runs diff ${id}.\n${check.stderr.trim()}`);
  await git(run.top, ['apply', '-p1', '-'], { input: patch });
  return files;
}

export async function discardIsolatedRun(source: string, id: string): Promise<void> {
  const run = await requireRun(source, id);
  const worktree = await worktreePath(run.common, id);
  if (await exists(worktree)) {
    await unlinkDependencies(path.join(worktree, path.relative(run.top, await realpath(source))));
    await unlinkDependencies(worktree);
    await git(run.top, ['worktree', 'remove', '--force', worktree]);
  }
  await git(run.top, ['update-ref', '-d', ref(id, 'result')], { allowFailure: true });
  await git(run.top, ['update-ref', '-d', ref(id, 'base')]);
}

/**
 * Uncommitted changes of a Git working tree against HEAD, new files included, for a reviewer to read.
 * Read-only: the index is never touched. Returns undefined outside a Git repository.
 */
export async function workingDiff(cwd: string, maxChars = 60_000): Promise<string | undefined> {
  if ((await git(cwd, ['rev-parse', '--verify', 'HEAD'], { allowFailure: true })).code !== 0) return undefined;
  const flags = ['--no-ext-diff', '--no-textconv', '--no-color'];
  let diff = (await git(cwd, ['diff', ...flags, 'HEAD', '--'])).stdout;
  const untracked = (await git(cwd, ['ls-files', '--others', '--exclude-standard', '-z'])).stdout.split('\0').filter(Boolean);
  // --no-index exits 1 when the files differ, which is always the case here.
  for (const file of untracked) diff += (await git(cwd, ['diff', ...flags, '--no-index', '--', '/dev/null', file], { allowFailure: true })).stdout;
  return diff.length > maxChars ? `${diff.slice(0, maxChars)}\n[diff truncated at ${maxChars} characters]` : diff;
}

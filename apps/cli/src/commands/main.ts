import { parseArgs } from 'node:util';
import { MarsError, MODEL_CATALOG, createCredentialStore, loadConfig, projectConfigPath, routeTask, saveConfig } from '../../../../packages/sdk/src/internal.js';
import { validTarget } from '../terminal.js';
import { authCommand, authenticatedProviders, loginCommand } from './auth.js';
import { agentsCommand, checkCommand, initCommand, configCommand, doctorCommand, evidenceCommand, healthCommand, modelsCommand, resumeSession, runTask, selectModel, sessionsCommand, skillsCommand, workflowsCommand } from './index.js';
import { interactive } from '../interactive/repl.js';
import { help, safe, workspaceRoot } from '../utils/common.js';
import { resolveTarget } from '../session.js';
import { knowledgeCommand, learnCommand } from './knowledge.js';
import { runsCommand } from './runs.js';
import { featuresCommand, nextCommand } from './features.js';
export async function main(): Promise<void> {
  let parsed;
  try {
    parsed = parseArgs({ allowPositionals: true, options: {
      model: { type: 'string' }, workspace: { type: 'string' }, script: { type: 'string' },
      'allow-shell': { type: 'boolean' }, 'api-key': { type: 'boolean' }, browser: { type: 'boolean' }, device: { type: 'boolean' },
      'max-turns': { type: 'string' }, 'max-tool-calls': { type: 'string' }, timeout: { type: 'string' }, 'max-retries': { type: 'string' }, 'retry-delay': { type: 'string' }, 'repair-attempts': { type: 'string' }, 'auto-edits': { type: 'boolean' }, 'patch-edits': { type: 'boolean' }, 'draft-edits': { type: 'boolean' }, 'context-file': { type: 'string', multiple: true }, 'reuse-verified': { type: 'string' }, 'budget-cost': { type: 'string' }, prices: { type: 'string' }, 'fallback-implementer': { type: 'string' }, 'budget-time': { type: 'string' }, 'budget-requests': { type: 'string' }, 'budget-tokens': { type: 'string' }, isolate: { type: 'boolean' }, receipt: { type: 'string' }, stat: { type: 'boolean' }, report: { type: 'string' }, sandbox: { type: 'string' }, route: { type: 'boolean' }, workflow: { type: 'string' }, engine: { type: 'string' }, 'engine-model': { type: 'string' }, implementer: { type: 'string' }, reviewer: { type: 'string' }, 'light-reviewer': { type: 'string' }, 'review-rounds': { type: 'string' }, 'max-features': { type: 'string' }, ci: { type: 'boolean' }, 'max-attempts': { type: 'string' }, verify: { type: 'boolean' }, json: { type: 'boolean' }, 'no-save': { type: 'boolean' }, 'no-animation': { type: 'boolean' },
      help: { type: 'boolean', short: 'h' }, version: { type: 'boolean', short: 'v' },
    } });
  } catch { throw new MarsError('ConfigurationError', 'Invalid command arguments. Use --help.'); }
  const { values, positionals } = parsed;
  if (values.help) { process.stdout.write(help); return; }
  if (values.version) { process.stdout.write('0.1.0\n'); return; }
  const command = positionals[0];
  if (command === 'resume' && (!process.stdin.isTTY || !process.stdout.isTTY)) throw new MarsError('ConfigurationError', 'Resuming an interactive session requires a terminal.');
  const known = new Set(['run', 'login', 'logout', 'auth', 'resume', 'new', 'sessions', 'check', 'models', 'route', 'workflows', 'doctor', 'init', 'config', 'skills', 'memory', 'learn', 'evidence', 'health', 'runs', 'agents', 'features', 'next']);
  const shorthand = Boolean(command && !known.has(command) && !command.startsWith('/'));
  if (values.report !== undefined && command !== 'run' && !shorthand) throw new MarsError('ConfigurationError', '--report requires a non-interactive task.');
  if (values.receipt !== undefined && command !== 'run' && !shorthand) throw new MarsError('ConfigurationError', '--receipt requires a non-interactive task.');
  if (values.isolate === true && command !== 'run' && !shorthand) throw new MarsError('ConfigurationError', '--isolate requires a non-interactive task.');
  if (values['repair-attempts'] !== undefined && typeof values.workflow !== 'string') throw new MarsError('ConfigurationError', '--repair-attempts requires --workflow.');
  if (values.engine !== undefined && !['claude', 'codex'].includes(String(values.engine))) throw new MarsError('ConfigurationError', '--engine must be claude or codex.');
  if (values.engine !== undefined && typeof values.workflow !== 'string') throw new MarsError('ConfigurationError', '--engine requires --workflow bugfix.');
  if (values.engine === 'claude' && process.env.MARS_EVAL_CLAUDE_LOGIN === '1') process.stderr.write('[engine] MARS_EVAL_CLAUDE_LOGIN=1: Claude Code runs with its own login. Developer evaluation only; not a supported product mode.\n');
  else if (values.engine === 'claude' && !process.env.ANTHROPIC_API_KEY) throw new MarsError('ConfigurationError', '--engine claude needs ANTHROPIC_API_KEY: MARS runs Claude Code only with an Anthropic API key, never with a Claude subscription login.');
  if ((values['budget-cost'] === undefined) !== (values.prices === undefined)) throw new MarsError('ConfigurationError', '--budget-cost and --prices must be provided together.');
  for (const flag of ['implementer', 'fallback-implementer', 'auto-edits', 'patch-edits', 'draft-edits', 'context-file', 'reuse-verified', 'reviewer', 'light-reviewer', 'review-rounds'] as const) if (values[flag] !== undefined && values.workflow !== 'cross-review' && command !== 'next') throw new MarsError('ConfigurationError', `--${flag} requires --workflow cross-review.`);
  if (values.engine !== undefined && values.workflow === 'cross-review') throw new MarsError('ConfigurationError', '--engine does not apply to cross-review: use --implementer and --reviewer.');
  if (values['engine-model'] !== undefined && values.engine === undefined) throw new MarsError('ConfigurationError', '--engine-model requires --engine.');
  if (command === 'run' && !positionals.slice(1).join(' ').trim()) throw new MarsError('ConfigurationError', 'Provide a task to run.');
  if (command === 'doctor') { await doctorCommand(await workspaceRoot(typeof values.workspace === 'string' ? values.workspace : undefined), values.sandbox); return; }
  if (command === 'auth') { await authCommand(positionals, createCredentialStore()); return; }
  if (command === 'logout') { if (!positionals[1]) throw new MarsError('ConfigurationError', 'Provide a provider to logout.'); await authCommand(['auth', 'logout', positionals[1]], createCredentialStore()); return; }
  if (command === 'login') { if (!process.stdin.isTTY) throw new MarsError('ConfigurationError', 'Login requires an interactive terminal.'); await loginCommand(positionals[1], values as Record<string, unknown>, createCredentialStore()); return; }
  if (command === 'models') { await modelsCommand(values.json === true); return; }
  if (command === 'workflows') { await workflowsCommand(); return; }
  if (command === 'features') { await featuresCommand(await workspaceRoot(typeof values.workspace === 'string' ? values.workspace : undefined), values.json === true); return; }
  if (command === 'next') { await nextCommand(await workspaceRoot(typeof values.workspace === 'string' ? values.workspace : undefined), values as Record<string, unknown>, createCredentialStore()); return; }
  if (command === 'agents') { await agentsCommand(await workspaceRoot(typeof values.workspace === 'string' ? values.workspace : undefined), values.json === true); return; }
  let root = await workspaceRoot(typeof values.workspace === 'string' ? values.workspace : undefined);
  if (command === 'init') { await initCommand(root, values.ci === true); return; }
  if (command === 'config') { await configCommand(positionals, root); return; }
  if (command === 'sessions') { await sessionsCommand(root, values.json === true); return; }
  if (command === 'check') { await checkCommand(root, values as Record<string, unknown>, values.json === true); return; }
  if (command === 'memory') { await knowledgeCommand(root, 'memory', positionals.slice(1), values.json === true); return; }
  if (command === 'learn') {
    if (values['no-save'] === true) throw new MarsError('ConfigurationError', 'learn saves a pending procedure. Omit --no-save to request this operation.');
    await learnCommand(root, positionals[1], values.json === true); return;
  }
  if (command === 'skills') { if (positionals.length > 1) await knowledgeCommand(root, 'skill', positionals.slice(1), values.json === true); else await skillsCommand(root, values.json === true); return; }
  if (command === 'runs') { await runsCommand(root, positionals.slice(1), values as Record<string, unknown>, values.json === true); return; }
  if (command === 'evidence') { await evidenceCommand(root, positionals[1] ?? 'show', values.json === true); return; }
  if (command === 'health') { await healthCommand(root, createCredentialStore(), values.json === true); return; }
  const credentials = createCredentialStore();
  const task = command === 'run' || command === 'route' ? positionals.slice(1).join(' ').trim() : shorthand ? positionals.join(' ').trim() : undefined;
  if (command === 'route' && !task) throw new MarsError('ConfigurationError', 'Provide a task to route.');
  if (!process.stdin.isTTY && !task && command !== 'resume') { process.stdout.write(help); return; }
  let target: string;
  let resumeId: string | undefined;
  if (command === 'resume') {
    resumeId = positionals[1];
    if (!resumeId) throw new MarsError('ConfigurationError', 'Provide a session ID.');
    const resumed = await resumeSession(resumeId, root, typeof values.workspace === 'string');
    root = resumed.root;
    const session = resumed.session;
    target = (typeof values.model === 'string' ? values.model : undefined) ?? session.model;
  } else if (!task && process.stdin.isTTY && !values.model) {
    const configured = (await loadConfig(root)).config.model.default;
    const preferred = process.env.MARS_MODEL || configured;
    const connected = await authenticatedProviders(credentials);
    target = preferred && validTarget(preferred) && [...connected, 'fake', 'ollama'].includes(preferred.split(':')[0]!)
      ? preferred : connected.length ? MODEL_CATALOG.find(model => model.provider === connected[0])!.id : await selectModel(root, credentials, preferred);
  } else {
    const resolved = await resolveTarget(values as Record<string, unknown>, root, task, credentials);
    target = resolved.target;
    if (resolved.route && task) process.stderr.write(`[route] ${resolved.route.role} → ${resolved.route.target} (${resolved.route.reason})\n`);
    if (command === 'route') { process.stdout.write(`${JSON.stringify(resolved.route ?? routeTask(task ?? '', { explicit: target }), null, 2)}\n`); return; }
  }
  if (command === 'resume' || !task) { await interactive(root, values as Record<string, unknown>, credentials, target, resumeId); return; }
  await runTask(target, root, values as Record<string, unknown>, credentials, task, resumeId);
}

export function report(error: unknown): number {
  const known = error instanceof MarsError;
  const cancelled = (known && error.code === 'CancelledError') || (error instanceof Error && error.name === 'AbortError');
  process.stderr.write(cancelled ? 'Cancelled.\n' : known ? `${error.code}: ${safe(error.message)}\n` : `MARS failed: ${safe(error instanceof Error ? error.message : 'Check the workspace and configuration.')}\n`);
  return cancelled ? 130 : 1;
}

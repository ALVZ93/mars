import { z } from 'zod';
import { MarsError } from '../../core/src/index.js';
import { isTestPath } from './contract.js';

export function chooseEditMode(files: ReadonlyMap<string, string>): 'draft' | 'patch' {
  const sources = [...files].filter(([path]) => !isTestPath(path));
  return sources.length === 1 && Buffer.byteLength(sources[0]![1]) >= 1024 ? 'patch' : 'draft';
}

const draft = (paths?: string[]) => z.strictObject({
  summary: z.string().max(1000),
  edits: z.array(z.strictObject({
    path: paths ? z.enum(paths) : z.string(),
    content: z.string().min(1).describe('Complete replacement source, or ONLY new tests to append for test files.'),
  })).min(1).max(Math.min(12, paths?.length ?? 12)).describe('One entry per changed file. Combine all new tests for a file in a single entry.'),
});

const draftOutput = draft();
export const draftSchema = (paths: string[]) => z.toJSONSchema(draft(paths));

export function syntaxDiagnostic(output: string) {
  const line = /^[ \t]*SyntaxError(?: \[Error\])?: (?:missing |Unexpected |Invalid or unexpected |Unterminated |Identifier )[^\r\n]*/im.exec(output)?.[0];
  if (line && !/\bJSON\b/i.test(line)) return line.trim().slice(0, 300);
}

const patch = (paths: string[]) => z.strictObject({
  summary: z.string().min(1).max(1000),
  edits: z.array(z.strictObject({
    path: z.enum(paths.filter(path => !isTestPath(path))),
    find: z.string().describe('Unique exact source substring, including indentation.'),
    replace: z.string().describe('Literal replacement text.'),
  })).max(24),
  appendTests: z.array(z.strictObject({
    path: z.enum(paths.filter(isTestPath)),
    content: z.string().min(1).describe('Only new regression tests to append, using existing imports.'),
  })).max(12),
});

export function patchSchema(paths: string[]) {
  if (!paths.some(isTestPath) || paths.every(isTestPath)) {
    throw new MarsError('ConfigurationError', '--patch-edits requires both source and test files.');
  }
  return z.toJSONSchema(patch(paths));
}

export function syntaxSchema(paths: string[]) {
  return z.toJSONSchema(patch(paths).omit({ appendTests: true }));
}

export function planPatch(output: unknown, originals: ReadonlyMap<string, string>, correction = false) {
  const paths = [...originals.keys()];
  const schema = patch(paths);
  const parsed = correction && !paths.some(isTestPath)
    ? schema.omit({ appendTests: true }).transform(data => ({ ...data, appendTests: [] })).safeParse(output)
    : schema.safeParse(output);
  if (!parsed.success) throw new MarsError('ToolExecutionError', 'Invalid patch proposal.');
  const { summary, edits, appendTests } = parsed.data;
  if (correction && !edits.length && !appendTests.length) return { summary, planned: new Map<string, string>() };
  const replacements = new Map<string, string>();
  for (const { path, find, replace } of edits) {
    const original = originals.get(path);
    if (original === undefined || replace.includes('\0')) throw new MarsError('ToolExecutionError', 'Invalid patch target or content.');
    const normalize = (text: string) => text.replace(/\r?\n/g, original.includes('\r\n') ? '\r\n' : '\n');
    const replacement = normalize(replace);
    const text = replacements.get(path) ?? original;
    const match = normalize(find);
    const index = text.indexOf(match);
    if (!match.trim() || index < 0 || text.lastIndexOf(match) !== index) {
      throw new MarsError('ToolExecutionError', 'Each patch must match exactly one source fragment.');
    }
    // Slice to keep replacement strings such as $& and $1 literal.
    replacements.set(path, text.slice(0, index) + replacement + text.slice(index + match.length));
  }
  const files = Array.from(replacements, ([path, content]) => ({ path, content }));
  return planDraft({ summary, edits: [...files, ...appendTests] }, originals, correction);
}

export function planDraft(output: unknown, originals: ReadonlyMap<string, string>, correction = false) {
  const parsed = draftOutput.safeParse(output);
  if (!parsed.success) throw new MarsError('ToolExecutionError', 'Invalid structured edit proposal.');
  const planned = new Map<string, string>();
  let bytes = 0;
  for (const { path, content } of parsed.data.edits) {
    const original = originals.get(path);
    if (original === undefined || planned.has(path) || content.includes('\0') || !content.trim()) {
      throw new MarsError('ToolExecutionError', 'Draft requires unique, nonempty edits to supplied files only.');
    }
    const eol = original.includes('\r\n') ? '\r\n' : '\n';
    const text = content.replace(/\r?\n/g, eol);
    const next = isTestPath(path) ? original + eol + text : text;
    bytes += Buffer.byteLength(next);
    if (bytes > 24 * 1024) throw new MarsError('LimitError', 'Draft exceeds 24 KiB.');
    planned.set(path, next);
  }
  if (!correction && ![...planned.keys()].some(isTestPath)) throw new MarsError('ToolExecutionError', 'A draft must append a regression test.');
  return { summary: parsed.data.summary, planned };
}

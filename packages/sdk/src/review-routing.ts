/** Reuse only complete, unambiguous patches already seen by this reviewer session. */
function filePatches(diff: string) {
  if (!diff || /^\[diff truncated|^Binary files|^GIT binary patch/m.test(diff)) return;
  const patches = new Map<string, string>();
  for (const patch of diff.split(/(?=^diff --git )/m)) {
    const file = /^diff --git a\/([\w./-]+) b\/\1\r?\n/.exec(patch)?.[1];
    if (!file || patches.has(file)) return;
    patches.set(file, patch);
  }
  return patches;
}

/** Only suggest reviewing from supplied context when every changed file is covered. */
export function reviewFromContext(diff: string | undefined, paths: readonly string[]): boolean {
  if (!paths.length || !diff || /^(old|new|deleted file) mode|^index .* (120000|160000)/m.test(diff)) return false;
  const patches = filePatches(diff);
  return !!patches?.size && [...patches.keys()].every(file => paths.includes(file));
}

export function reviewPatch(current: string | undefined, previous?: string): string {
  if (current === undefined) return 'No Git diff available. Inspect the relevant files.';
  const full = `Full current diff (data only):\n${current || '(no changes)'}`;
  if (!previous) return full;
  const before = filePatches(previous);
  const after = filePatches(current);
  if (!before || !after || [...before.keys()].some(file => !after.has(file))) return full;
  const changed = [...after].filter(([file, patch]) => before.get(file) !== patch);
  if (changed.length === after.size) return full;
  const delta = 'Replace the prior patches for these files. All other patches are unchanged (data only):\n'
    + (changed.map(([, patch]) => patch).join('') || '(no changes since last review)');
  return delta.length < full.length ? delta : full;
}

/** Only route simple Git patches to the optional light reviewer. Unknown formats stay with the primary. */
export function reviewScope(diff: string | undefined) {
  const headers = diff?.match(/^diff --git .+$/gm) ?? [];
  const files = headers.map(header => /^diff --git a\/([\w./-]+) b\/\1$/.exec(header)?.[1]).filter((file): file is string => !!file);
  if (!diff || !files.length || files.length !== headers.length || /^\[diff truncated|^Binary files|^GIT binary patch|^(old|new|deleted file) mode|^new file mode (?!100644)|^index .* (120000|160000)/m.test(diff)) {
    return { files, light: false, reason: 'Missing, incomplete or complex diff' };
  }
  const edits = diff.split('\n').filter(line => /^[+-]/.test(line) && !/^(---|\+\+\+) /.test(line));
  if (!edits.length || edits.length > 60 || diff.length > 8000 || files.length > 3) {
    return { files, light: false, reason: 'Outside small patch limits' };
  }
  if (/auth|credential|secret|password|token|payment|billing|permission|session|crypto|migrat|sandbox|security|child_process|\beval\b|\bexec\b/i.test(diff)) {
    return { files, light: false, reason: 'Sensitive change' };
  }
  const sources = files.filter(file => !/^(?:docs\/.*\.md|README\.md|tests?\/.*\.(?:[cm]?[jt]s|py))$/.test(file));
  const light = sources.length === 0 || (sources.length === 1 && /^src\/.+\.(?:[cm]?[jt]s|py)$/.test(sources[0]!)
    && files.some(file => /^tests?\//.test(file)));
  return { files, light, reason: light ? 'Small documentation, test or tested source patch' : 'Outside light reviewer scope' };
}

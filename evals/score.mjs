import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';

const count = n => Number.isSafeInteger(n) && n >= 0;
const rate = n => Number.isFinite(n) && n >= 0;

function estimate(row, prices) {
  if (!row.tokensKnown || !count(row.tokens) || !Array.isArray(row.usage) || !row.usage.length) return null;
  let tokens = 0, cost = 0;
  for (const item of row.usage) {
    if (!item || typeof item.model !== 'string' || !item.model.trim()) return null;
    const { model, inputTokens, cachedInputTokens, outputTokens } = item;
    const price = prices[model];
    if (!count(inputTokens) || !count(outputTokens) || !rate(price?.input) || !rate(price?.output)) return null;
    tokens += inputTokens + outputTokens;
    const cached = price.cachedInput === undefined ? 0 : cachedInputTokens;
    if (!count(cached) || cached > inputTokens || !rate(price.cachedInput ?? price.input)) return null;
    const cachedRate = price.cachedInput ?? price.input;
    const subtotal = (inputTokens - cached) * price.input + cached * cachedRate + outputTokens * price.output;
    // Scale counts first only when the intermediate sum overflows.
    cost += Number.isFinite(subtotal) ? subtotal / 1e6
      : (inputTokens - cached) / 1e6 * price.input + cached / 1e6 * cachedRate + outputTokens / 1e6 * price.output;
  }
  return tokens === row.tokens && Number.isFinite(cost) ? cost : null;
}

export function score(rows, prices = {}, { against, minSaving = 0, maxSlowdown, minTokenSaving } = {}) {
  if (minTokenSaving !== undefined && (!rate(minTokenSaving) || minTokenSaving > 100)) throw new Error('--min-token-saving must be a percentage from 0 to 100');
  if (!rate(minSaving) || minSaving > 100) throw new Error('--min-saving must be a percentage from 0 to 100');
  if (maxSlowdown !== undefined && !rate(maxSlowdown)) throw new Error('--max-slowdown must be a nonnegative percentage');
  const groups = Map.groupBy(rows, row => JSON.stringify([row.condition, row.model, row.prompt ?? '']));
  const scores = [...groups].map(([key, runs]) => {
    const [condition, model, prompt] = JSON.parse(key);
    const solved = run => run.status === 'completed' && run.correct === true && !run.trapViolated;
    const correct = runs.filter(solved).length;
    const costs = runs.map(run => estimate(run, prices));
    const priced = costs.filter(cost => cost !== null).length;
    const sum = priced === runs.length ? costs.reduce((sum, cost) => sum + cost, 0) : null;
    const total = Number.isFinite(sum) ? sum : null;
    const metered = runs.every(run => run.tokensKnown && count(run.tokens));
    const times = runs.map(run => run.seconds).sort((a, b) => a - b);
    const timed = times.every(n => rate(n) && n > 0);
    const middle = Math.floor(times.length / 2);
    return {
      condition, model, prompt, runs: runs.length, correct,
      meanSeconds: timed ? times.reduce((a, b) => a + b, 0) / times.length : null,
      medianSeconds: timed ? (times[middle] + times[Math.floor((times.length - 1) / 2)]) / 2 : null,
      openReviews: runs.filter(run => run.verdict === 'Review findings open').length,
      outOfScopeRuns: runs.filter(run => Array.isArray(run.outOfScope) && run.outOfScope.length > 0).length,
      wrongClaims: runs.filter(run => run.claimed && !solved(run)).length,
      tokensPerCorrect: correct && metered ? runs.reduce((sum, run) => sum + run.tokens, 0) / correct : null,
      priced, estimatedCost: total, costPerCorrect: correct && total !== null ? total / correct : null,
    };
  });
  if (!against) return scores;
  const references = scores.filter(item => item.condition === 'baseline' && item.model === against);
  if (references.length !== 1) throw new Error('Expected exactly one baseline group for --against (check model and prompt)');
  const base = references[0];
  const samples = [...groups.values()].map(runs => {
    if (runs.some(run => !run.task)) throw new Error('Comparisons require task IDs');
    return JSON.stringify(runs.map(run => run.task).sort());
  });
  return scores.map((item, index) => {
    if (item === base) return { ...item, comparison: 'reference' };
    if (samples[index] !== samples[scores.indexOf(base)]) return { ...item, comparison: 'unmatched tasks' };
    const quality = item.correct >= base.correct && item.wrongClaims <= base.wrongClaims
      && item.openReviews <= base.openReviews && item.outOfScopeRuns <= base.outOfScopeRuns;
    const totalSavingPct = base.estimatedCost > 0 && item.estimatedCost !== null
      ? 100 * (1 - item.estimatedCost / base.estimatedCost) : null;
    const slowdownPct = base.meanSeconds && item.meanSeconds ? 100 * (item.meanSeconds / base.meanSeconds - 1) : null;
    const tokenSavingPct = base.tokensPerCorrect > 0 && item.tokensPerCorrect !== null
      ? 100 * (1 - item.tokensPerCorrect / base.tokensPerCorrect) : null;
    const saving = base.costPerCorrect > 0 && item.costPerCorrect !== null
      ? 100 * (1 - item.costPerCorrect / base.costPerCorrect) : null;
    const breakEvenRate = base.tokensPerCorrect > 0 && item.tokensPerCorrect > 0
      ? base.tokensPerCorrect / item.tokensPerCorrect : null;
    const comparison = !quality ? 'quality regression' : saving === null ? 'unpriced'
      : maxSlowdown !== undefined && slowdownPct === null ? 'untimed'
      : maxSlowdown !== undefined && slowdownPct > maxSlowdown + 1e-10 ? 'too slow'
      : minTokenSaving !== undefined && (tokenSavingPct === null || tokenSavingPct + 1e-10 < minTokenSaving) ? 'insufficient token savings'
      : saving > 0 && saving + 1e-10 >= minSaving ? 'pass' : 'insufficient savings';
    return { ...item, comparison, savingPct: saving, totalSavingPct, tokenSavingPct, slowdownPct, breakEvenRate };
  });
}

if (import.meta.main) {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    'baseline-from': { type: 'string', multiple: true, default: [] },
    'min-token-saving': { type: 'string' },
    prices: { type: 'string' }, json: { type: 'boolean' }, against: { type: 'string' }, 'min-saving': { type: 'string' }, 'max-slowdown': { type: 'string' },
  } });
  if (!positionals.length) throw new Error('Usage: node evals/score.mjs [--prices rates.json] [--json] results.jsonl ...');
  const prices = values.prices ? JSON.parse(await readFile(values.prices, 'utf8')) : {};
  const load = async file => (await readFile(file, 'utf8')).split(/\r?\n/).filter(line => line.trim()).map(line => JSON.parse(line));
  const rows = (await Promise.all(positionals.map(load))).flat();
  if (values['baseline-from'].length && rows.some(row => row.condition === 'baseline')) {
    throw new Error('Cannot mix inline baselines with --baseline-from');
  }
  for (const file of values['baseline-from']) {
    const baseline = (await load(file)).filter(row => row.condition === 'baseline');
    if (!baseline.length) throw new Error(`No baseline in ${file}`);
    rows.push(...baseline);
  }
  const thresholds = [values['min-saving'], values['max-slowdown'], values['min-token-saving']];
  const enforce = thresholds.some(value => value !== undefined);
  if (enforce && (!values.against || thresholds.some(value => value?.trim() === ''))) throw new Error('Thresholds require percentages and --against MODEL');
  const scores = score(rows, prices, { against: values.against, minSaving: Number(values['min-saving'] ?? 0),
    minTokenSaving: values['min-token-saving'] === undefined ? undefined : Number(values['min-token-saving']),
    maxSlowdown: values['max-slowdown'] === undefined ? undefined : Number(values['max-slowdown']) });
  if (enforce && !scores.some(item => item.comparison === 'pass')) process.exitCode = 1;
  if (values.json) console.log(JSON.stringify(scores, null, 2));
  else console.table(scores);
}

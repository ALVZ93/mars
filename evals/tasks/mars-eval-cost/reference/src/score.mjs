const count = n => Number.isSafeInteger(n) && n >= 0;
const rate = n => Number.isFinite(n) && n >= 0;

function estimate(row, prices) {
  if (!row.tokensKnown || !count(row.tokens) || !row.usage?.length) return null;
  let tokens = 0, cost = 0;
  for (const { model, inputTokens, outputTokens } of row.usage) {
    const price = prices[model];
    if (!count(inputTokens) || !count(outputTokens) || !rate(price?.input) || !rate(price?.output)) return null;
    tokens += inputTokens + outputTokens;
    cost += (inputTokens * price.input + outputTokens * price.output) / 1e6;
  }
  return tokens === row.tokens ? cost : null;
}

export function score(rows, prices = {}) {
  const groups = Map.groupBy(rows, row => JSON.stringify([row.condition, row.model, row.prompt ?? '']));
  return [...groups].map(([key, runs]) => {
    const [condition, model, prompt] = JSON.parse(key);
    const solved = run => run.status === 'completed' && run.correct === true && !run.trapViolated;
    const correct = runs.filter(solved).length;
    const costs = runs.map(run => estimate(run, prices));
    const priced = costs.filter(cost => cost !== null).length;
    const total = priced === runs.length ? costs.reduce((sum, cost) => sum + cost, 0) : null;
    const metered = runs.every(run => run.tokensKnown && count(run.tokens));
    return {
      condition, model, prompt, runs: runs.length, correct,
      wrongClaims: runs.filter(run => run.claimed && !solved(run)).length,
      tokensPerCorrect: correct && metered ? Math.round(runs.reduce((sum, run) => sum + run.tokens, 0) / correct) : null,
      priced, estimatedCost: total, costPerCorrect: correct && total !== null ? total / correct : null,
    };
  });
}

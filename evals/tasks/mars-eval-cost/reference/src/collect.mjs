export function collect(turns) {
  const count = n => Number.isSafeInteger(n) && n >= 0;
  if (!turns.length || turns.some(turn => !count(turn.inputTokens) || !count(turn.outputTokens))) {
    return { usage: [], tokens: null, tokensKnown: false };
  }
  return { tokens: turns.reduce((sum, item) => sum + item.inputTokens + item.outputTokens, 0), tokensKnown: true, usage: turns };
}

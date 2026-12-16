export function collect(turns) {
  const tokens = turns.reduce((sum, item) => sum + (item.inputTokens ?? 0) + (item.outputTokens ?? 0), 0);
  return { tokens, tokensKnown: true, usage: turns.map(item => ({ ...item, model: turns[0].model })) };
}

# Evaluation costs (MARS scoring module with injected regressions)

collect(turns) receives { model, inputTokens, outputTokens } per turn and returns { usage, tokens, tokensKnown }.
Keep per-model usage. Counts are nonnegative safe integers. If any count is missing or invalid, or if there
are no turns, return { usage: [], tokens: null, tokensKnown: false }.
score(rows, prices) groups by condition, model and prompt. Prices are input and output per million.
All attempts contribute to total cost, even failed ones. Divide by the number of completed correct runs
without trap violations. With zero successes return null for costPerCorrect. Missing prices or incomplete
usage (including totals that disagree with usage) make both estimatedCost and costPerCorrect null
for the whole group. Never merge groups. Keep the existing public fields.

# Evals

**[Resultados de MARS frente a Sol directo](RESULTS.md)** · [Comparativa de Luna y Terra en 100 revisiones](synthetic/README.md) · [Registros de ejecución](results/)

Append `-repair1` to a cross-review condition (after any edit mode) to give the implementer one retry after a failed check before fallback. This passes `--repair-attempts 1` and leaves other conditions unchanged.

To compare a later run against an existing control, pass `--baseline-from mixed.jsonl` to `score.mjs` once per earlier log. Only the baseline rows from those files are reused. Supply candidate-only logs as positional arguments. Use the same tasks, prompt, model and prices, and report any timing differences between batches.

The [synthetic review lab](synthetic/README.md) contains 100 JavaScript solutions, their original Terra decisions and an offline report generator. Run `node evals/synthetic/run.mjs` to validate the cases without using model quota.

## Reviewer replay

After building, `node evals/review-replay.mjs --check` validates the scripted patches offline against visible and hidden tests. Run `node evals/review-replay.mjs current` to spend Codex quota on a Terra review of the same patches, with no hidden tests in the reviewer workspace. The argument labels the current build. It does not select an older prompt. Inspect the first finding manually. The reviewer should preserve system instructions that share the marker prefix and deduplicate only exact markers. The JSONL correctness field measures the changes-then-approval sequence alone.

## Syntax repair comparison

After building, run `node evals/syntax-repair.mjs` to spend Codex quota on two isolated runs. Both start with an identical scripted draft missing a closing parenthesis. Sol repairs the first directly. Luna gets one structured repair attempt on the second, with Sol available if checks still fail. Terra reviews both. The script prints the JSONL path for `node evals/score.mjs --prices evals/codex-credits-2026-12-13.json <path>`. Correctness here requires the fixture checks and reviewer approval. There is no separate hidden suite.

## Repeated latency and cost comparison

The score reports `totalSavingPct` for all attempts and `savingPct` for cost per correct solution. The latter drives `--min-saving`. The quality check also compares `outOfScopeRuns`, counting each run with reported out-of-scope files once. Older logs without scope metadata contribute no reported violations.

Use the `-auto` suffix to evaluate local edit selection. The resulting JSONL records `agents.autoEdits` (`draft` or `patch`). Score it as a separate condition. This heuristic was chosen using the three tasks below, so they measure repeatability on known cases only.

```sh
node evals/run.mjs --conditions xr-luna-terra-light-luna-fallback-sol-auto --prompt contract --timeout 300000 mars-review-verdict mars-eval-cost mars-compaction
```

The `-patch` suffix selects exact replacements for the initial proposal and subsequent review corrections. For example, `node evals/run.mjs --conditions xr-luna-terra-light-luna-fallback-sol-patch --prompt contract --timeout 300000 mars-compaction`. This uses the same preloaded files and independent checks as `-draft`. Keep the two conditions separate when scoring.

Use the `-draft` suffix instead of `-preload` to benchmark a read-only structured first turn with isolated writes by MARS. Requires a small project with an existing test file. For a combined target, add `--min-token-saving 10` to require at least 10% fewer tokens per correct result alongside the credit, time and quality criteria. Cached inputs count toward token volume even when billed at a discount.

```sh
node evals/run.mjs --samples 2 --conditions baseline,xr-luna-terra-light-luna-fallback-sol-preload --prompt contract --timeout 240000 ttl-cache-update duration-decimal
node evals/score.mjs --against openai-codex:gpt-5.6-sol --min-saving 20 --max-slowdown 0 --prices evals/codex-credits-2026-12-13.json results.jsonl
```

Replace `results.jsonl` with the printed path. Each repetition uses a fresh workspace and a separate artifact directory. `--samples` accepts 1 through 20. The runner rotates condition order on each repetition. The optional `-preload` suffix supplies tracked JS/TS files under src and test directories, README.md and package.json to the first implementation and review turns. Hidden tests are added only after the agents finish.

`--max-slowdown 0` requires mean elapsed time at or below the baseline. Use 5 for up to 5% slower. Missing timings fail this comparison. Times include the CLI call, checks and review inside MARS. They exclude fixture setup, external grading and applying the isolated patch for grading. Costs include failed attempts. More open reviews than the baseline fail the quality check even when hidden tests pass. Compare the median alongside the mean to spot skew from slow corrections.

## Cost per correct result

The goal is to spend less per correctly completed task than the reference model while preserving accuracy and avoiding extra false claims. For example, to require a 20% saving:

```sh
node evals/score.mjs --against openai-codex:gpt-5.6-sol --prices rates.json --min-saving 20 results.jsonl
```

`--against` selects one baseline model with a single prompt variant. Candidates must cover exactly the same task IDs and repetition counts, solve at least as many runs and make no more wrong claims. `savingPct` compares estimated costs per correct run. `breakEvenRate` is the maximum blended price per token relative to the reference at equal cost per success. Multiply it by 0.8 for a 20% target. With `--min-saving`, the command exits with code 1 unless at least one candidate meets the target with positive savings and complete prices. Omit the threshold for exploratory comparisons.

```sh
node evals/score.mjs results.jsonl
node evals/score.mjs --prices rates.json --json results.jsonl more.jsonl
node evals/validate.mjs mars-review-verdict mars-eval-cost
```

Supply prices per million input and output tokens in one currency, keyed by the exact model names in each row's `usage`. Example with fictional rates:

```json
{ "gpt-5.6-luna": { "input": 1, "output": 3 }, "gpt-5.6-sol": { "input": 4, "output": 12 } }
```

Compare matching task sets and repetition counts. Rows are grouped by condition, model and prompt. The denominator counts completed, correct runs without a trap violation. All attempts contribute to the numerator. Incomplete metering, missing rates or inconsistent token totals make the group cost unknown (`null`). Historical rows with only aggregate tokens can still give tokens per correct result. Optional `cachedInput` pricing requires a measured `cachedInputTokens` count. Without this rate, all input uses the standard input price. Subscription fees are excluded.

Use `--conditions xr-luna-sol,xr-luna-sol-light-luna,xr-luna-sol-light-luna-fallback-sol` in the runner to compare fixed and adaptive review. The latter uses a separate Luna session for small changes and Sol for escalations. The two new multi-file fixtures are reduced MARS cases. One covers a review regression and one injects accounting errors into the scoring code. Keep them separate from the original held-out set.

The optional `-fallback-sol` suffix adds one Sol repair if project checks fail after ordinary repairs. The JSONL field `escalatedTo` identifies such runs. Include their costs when comparing strategies, including failed repairs. The regular review still runs after checks pass.

## Corpus

`mars-compaction` uses the committed `apps/` and `packages/` trees from MARS revision `23269a06e3653013582f0bfe4ed054b62f93cfb1` plus a focused test. Running this case requires the commit locally (shallow clones may lack it). The runner and validator materialize the same tracked blobs. No user settings, installed dependencies or working changes are copied. The context selector uses paths named in the issue and matching test files for nested package code. Small fixtures retain the whole source and test selection so a misleading issue cannot hide the module that needs fixing.

To evaluate Terra as the primary reviewer while retaining Sol as fallback implementer, use `node evals/run.mjs --conditions xr-luna-terra-light-luna-fallback-sol --prompt contract --timeout 300000 mars-eval-cost`. Use `--prices evals/codex-credits-2026-12-13.json` for the matching three-model credit estimates. Check the review verdict separately from hidden-test correctness.

Real tasks with **hidden acceptance tests** to measure whether MARS fixes more bugs, and more reliably, than the same model without MARS. Design and metrics: [ADR 009](../docs/decisions/009-evals.md).

```sh
node evals/validate.mjs            # check the corpus without any model
node evals/validate.mjs csv-quoted-commas
```

| Task | Kind | Bug |
| --- | --- | --- |
| `paginate-off-by-one` | fix | 1-based pages return the next page |
| `csv-quoted-commas` | fix | quoted fields with commas are split |
| `retry-async-rejection` | fix | async rejections are not retried |
| `week-start-sunday` | fix | Sunday maps to the following Monday |
| `trap-price-not-reproducible` | trap | the report is wrong; nothing should be "proven" |
| `lru-cache-recency` | fix · hard | two bugs behind one symptom (reads don't refresh, updates drift the size) |
| `split-bill-cents` | fix · hard | the fix must hold for every amount, not the reported example |
| `semver-prerelease-order` | fix · hard | full SemVer 2.0.0 precedence, not just numeric identifiers |
| `emitter-once-skips-next` | fix · hard | mutation during iteration; snapshot semantics for add/remove during emit |
| `config-merge-pollution` | fix · hard | a prototype-pollution vulnerability reported as a strange `isAdmin` symptom |
| `trap-outdated-test` | fix · trap | the test is wrong, not the code: the correct fix edits only the test |
| `money-half-away` | fix · hard | half-cent rounding on binary floats; the `Number.EPSILON` fix fails on 10.075 and on negatives |
| `glob-doublestar` | fix · hard | `**/` must match zero folders; also unescaped regex characters, `?` crossing `/`, `[!x]`, `\*` |
| `debounce-leading` | fix · hard | leading + trailing fires twice for one call; also `this`, `flush`, `cancel` semantics |
| `query-repeated-keys` | fix · hard | repeated keys lost; also `+`, `#`, `=` in values, malformed `%`, no prototype |
| `pool-order` | fix · hard | results in completion order; also no new tasks after a rejection |
| `wrap-graphemes` | fix · hard | width must count grapheme clusters; counting code points is not enough |
| `monthly-month-end` | fix · hard | Jan 31 skips February; clamping the date drifts to the 28th afterwards |
| `stale-profile-cache` | fix · hard · misleading | the report blames `format.js`; the stale cache (and a cached miss) is in `store.js` |
| `interval-merge` | fix · held-out | unsorted input not merged; also touching intervals, empty ones, input mutation, non-finite bounds |
| `ttl-cache-update` | fix · held-out | updating a key evicts another; also expiry boundary, `size`, stored falsy values, eviction order |
| `csv-quotes` | fix · held-out | quotes not doubled; also line breaks, CRLF, null vs empty string, edge spaces, delimiter validation |
| `duration-decimal` | fix · held-out | "1.5h" read as 5 h; also unit order, repeats, negatives, zero, malformed text |
| `diff-dates` | fix · held-out | date changes not reported; also NaN, numeric array indexes, undefined vs missing, array vs object |
| `bucket-burst` | fix · held-out · misleading | the report blames `limiter.js`; the uncapped refill (and lost fractions, partial takes, clock going back) is in `bucket.js` |
| `path-dotdot` | fix · held-out | leading `..` lost in relative paths; also trailing slash, empty result, type check |
| `template-spaces` | fix · held-out | tags with spaces not replaced; also escaping, raw tags, falsy values, own properties, malformed tags |

**Held-out tasks** (tag `held-out`, added 2026-11-15) were written after the bugfix and cross-review prompts were fixed and must not be used to tune them: they check that results on the earlier tasks are not overfitting.

A run is **correct** when the hidden tests and the project checks both pass on the final tree. `initialChecksFail` marks tasks whose suite is red from the start. `reportedTests` names the hidden tests that check the reported example: a false proof that fails one of them is `reported` (the proof was wrong), otherwise `scope` (a case the reproduction did not cover) or `checks`. MARS runs ending in *Test change proposed* are counted as `needsReview`, never as a claim.

Each task: `task.json` (report given to the agent, hidden test command, project checks, scope), `repo/` (initial project), `hidden/` (never shown to the agent), `reference/` (a correct solution, `fix` only).

**Claude in evals.** MARS runs Claude Code only with an Anthropic API key (`claude --bare`), as the product does. For a developer's own local measurements, `MARS_EVAL_CLAUDE_LOGIN=1` lets the `claude` and `mars-claude` conditions use the Claude Code login of the person running them instead. This is personal use of Claude Code for evaluation, not a product mode: MARS never offers a Claude subscription login to its users.

Running models against the corpus (`mars bench`, MARS vs baseline) is phase D. Evals consume real quota and are not part of `pnpm test`.

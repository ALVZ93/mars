# Evals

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

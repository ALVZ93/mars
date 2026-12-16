import { MarsError } from '../../core/src/index.js';
import type { ModelEvent, ModelProvider, ModelRequest } from '../../core/src/index.js';

export interface TaskBudgetLimits {
  /** Wall-clock limit for one operation, shared by every phase, repair and check. */
  maxDurationMs?: number;
  /** Model requests, including retries, across every phase and repair. */
  maxModelRequests?: number;
  /** Reported input+output tokens. Unreported usage is never counted as zero. */
  maxTokens?: number;
}

export interface CostBudget {
  limit: number;
  prices: Record<string, { input: number; cachedInput?: number; output: number }>;
}

export function validateCostBudget(cost?: CostBudget): CostBudget | undefined {
  if (!cost) return;
  const valid = (rate: number) => Number.isFinite(rate) && rate >= 0;
  if (!valid(cost.limit) || !cost.limit || !cost.prices || typeof cost.prices !== 'object' || Array.isArray(cost.prices)
    || !Object.keys(cost.prices).length || Object.values(cost.prices).some(p => !p || !valid(p.input) || !valid(p.output) || (p.cachedInput !== undefined && !valid(p.cachedInput)))) {
    throw new MarsError('ConfigurationError', 'Expected a positive cost limit and nonnegative input/output prices per million tokens by model.');
  }
  return structuredClone(cost);
}

export interface BudgetReport {
  limits: TaskBudgetLimits;
  modelRequests: number;
  tokens: number;
  /** False when at least one response did not report usage; `tokens` is then a lower bound. */
  tokensKnown: boolean;
  cost?: { limit: number; estimated: number | null };
  exceeded?: 'duration' | 'requests' | 'tokens' | 'cost' | 'unmetered';
}

export function validateBudget(limits: TaskBudgetLimits = {}): TaskBudgetLimits {
  for (const [key, value] of Object.entries(limits)) {
    if (!['maxDurationMs', 'maxModelRequests', 'maxTokens'].includes(key)) throw new MarsError('ConfigurationError', `Unknown budget limit: ${key}`);
    if (value !== undefined && (!Number.isSafeInteger(value) || value < 1)) throw new MarsError('ConfigurationError', 'Budget limits must be positive integers.');
  }
  return { ...limits };
}

const EXCEEDED = 'MarsBudgetExceeded';

export class TaskBudget {
  readonly #limits: TaskBudgetLimits;
  readonly #controller = new AbortController();
  #timer?: NodeJS.Timeout;
  #requests = 0;
  #tokens = 0;
  #cost?: CostBudget;
  #spent = 0;
  #tokensKnown = true;
  /** Attempts that have not (yet) reported usage: cancelled, failing or still streaming. */
  #unmetered = 0;
  #exceeded?: BudgetReport['exceeded'];
  readonly signal: AbortSignal;

  constructor(limits: TaskBudgetLimits, parent?: AbortSignal, cost?: CostBudget) {
    this.#limits = validateBudget(limits);
    this.#cost = cost;
    this.signal = parent ? AbortSignal.any([parent, this.#controller.signal]) : this.#controller.signal;
    if (limits.maxDurationMs) {
      this.#timer = setTimeout(() => this.#exceed('duration'), limits.maxDurationMs);
      this.#timer.unref?.();
    }
  }

  get exceeded(): BudgetReport['exceeded'] { return this.#exceeded; }

  report(): BudgetReport {
    const tokensKnown = this.#tokensKnown && this.#unmetered === 0;
    return { limits: { ...this.#limits }, modelRequests: this.#requests, tokens: this.#tokens, tokensKnown,
      ...(this.#cost ? { cost: { limit: this.#cost.limit, estimated: tokensKnown ? this.#spent / 1e6 : null } } : {}),
      ...(this.#exceeded ? { exceeded: this.#exceeded } : {}) };
  }

  dispose(): void { clearTimeout(this.#timer); }

  /** Fails an operation that finished after its budget ran out, so it never records success. */
  assertWithin(): void { if (this.#exceeded) throw this.#error(); }

  /** Converts the abort caused by an exhausted budget into a stable, non-retryable error. */
  translate(error: unknown): unknown {
    if (!this.#exceeded) return error;
    if (error instanceof MarsError && error.code === 'BudgetExceededError') return error;
    if (error instanceof MarsError && !['CancelledError', 'TimeoutError'].includes(error.code)) return error;
    return this.#error();
  }

  /** Checks the budget before each model request; never interrupts a running tool. */
  provider(inner: ModelProvider): ModelProvider {
    const budget = this;
    return {
      id: inner.id,
      ...(inner.listModels ? { listModels: inner.listModels.bind(inner) } : {}),
      async *stream(request: ModelRequest, signal: AbortSignal): AsyncIterable<ModelEvent> {
        budget.begin(request.model);
        for await (const event of inner.stream(request, signal)) {
          if (event.type === 'done') {
            budget.record(request.model, event.usage);
          }
          yield event;
        }
      },
    };
  }

  begin(model: string): void {
    if (this.#exceeded) throw this.#error();
    if (this.#limits.maxModelRequests && this.#requests >= this.#limits.maxModelRequests) this.#exceed('requests');
    else if (this.#limits.maxTokens && this.#tokens >= this.#limits.maxTokens) this.#exceed('tokens');
    else if (this.#cost && (!this.#tokensKnown || this.#unmetered)) this.#exceed('unmetered');
    else if (this.#cost && this.#spent >= this.#cost.limit * 1e6) this.#exceed('cost');
    if (this.#exceeded) throw this.#error();
    if (this.#cost && !Object.hasOwn(this.#cost.prices, model)) throw new MarsError('ConfigurationError', `Missing input/output prices for model ${model}.`);
    this.#requests++;
    this.#unmetered++;
  }

  record(model: string, usage?: { inputTokens: number; cachedInputTokens?: number; outputTokens: number }): void {
    this.#unmetered--;
    if (!usage || ![usage.inputTokens, usage.outputTokens].every(n => Number.isSafeInteger(n) && n >= 0)) {
      this.#tokensKnown = false;
      return;
    }
    this.#tokens += usage.inputTokens + usage.outputTokens;
    const price = this.#cost?.prices[model];
    if (!price) return;
    const cached = price.cachedInput === undefined ? 0 : usage.cachedInputTokens;
    if (cached === undefined || !Number.isSafeInteger(cached) || cached < 0 || cached > usage.inputTokens) {
      this.#tokensKnown = false;
      return;
    }
    this.#spent += price.input * (usage.inputTokens - cached) + (price.cachedInput ?? price.input) * cached + price.output * usage.outputTokens;
  }

  #exceed(reason: NonNullable<BudgetReport['exceeded']>): void {
    if (this.#exceeded) return;
    this.#exceeded = reason;
    // Only the timer aborts: request/token limits throw from the provider instead, so no pending promise is orphaned.
    if (reason === 'duration') this.#controller.abort(Object.assign(new Error('Task budget exceeded.'), { name: EXCEEDED }));
  }

  #error(): MarsError {
    if (this.#exceeded === 'unmetered') return new MarsError('BudgetExceededError', 'Usage incomplete. Cannot authorize another turn under the cost budget.');
    if (this.#exceeded === 'cost') return new MarsError('BudgetExceededError', `Estimated task cost reached the limit of ${this.#cost?.limit}.`);
    const limit = this.#exceeded === 'duration' ? `${this.#limits.maxDurationMs} ms` : this.#exceeded === 'requests' ? `${this.#limits.maxModelRequests} model requests` : `${this.#limits.maxTokens} reported tokens`;
    return new MarsError('BudgetExceededError', `Task budget exceeded (${limit}). Raise budget.* or split the task.`);
  }
}

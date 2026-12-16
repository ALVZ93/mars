import test from 'node:test';
import assert from 'node:assert/strict';
import { collect } from '../src/collect.mjs';
test('single request', () => assert.equal(collect([{ model: 'a', inputTokens: 10, outputTokens: 5 }]).tokens, 15));

import test from "node:test";
import assert from "node:assert/strict";
import { parseDuration } from "../src/duration.js";

test("parses hours and minutes", () => {
  assert.equal(parseDuration("1h30m"), 5_400_000);
});
test("parses milliseconds", () => {
  assert.equal(parseDuration("250ms"), 250);
});
test("rejects an empty text", () => {
  assert.throws(() => parseDuration(""), SyntaxError);
});

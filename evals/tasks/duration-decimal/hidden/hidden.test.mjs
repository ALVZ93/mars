import test from "node:test";
import assert from "node:assert/strict";
import { parseDuration } from "../src/duration.js";

test("reported case", () => {
  assert.equal(parseDuration("1.5h"), 5_400_000);
});
test("every unit", () => {
  assert.equal(parseDuration("1d2h3m4s5ms"), 86_400_000 + 7_200_000 + 180_000 + 4_000 + 5);
  assert.equal(parseDuration("90s"), 90_000);
});
test("spaces between components and around the text", () => {
  assert.equal(parseDuration("  2h 15m  "), 8_100_000);
});
test("fraction in the last component", () => {
  assert.equal(parseDuration("1h 2.25m"), 3_600_000 + 135_000);
  assert.equal(parseDuration("0.5s"), 500);
});
test("zero is valid", () => {
  assert.equal(parseDuration("0s"), 0);
  assert.equal(parseDuration("0h 0m"), 0);
});
test("negative durations", () => {
  assert.equal(parseDuration("-1m30s"), -90_000);
  assert.equal(parseDuration("-250ms"), -250);
});
test("wrong order and repeated units are rejected", () => {
  for (const text of ["30m1h", "1h1h", "5ms1s", "1s 2s"]) assert.throws(() => parseDuration(text), SyntaxError, text);
});
test("a fraction before the last component is rejected", () => {
  assert.throws(() => parseDuration("1.5h30m"), SyntaxError);
});
test("malformed text is rejected", () => {
  for (const text of ["", "   ", "15", "h", "abc", "1h foo", "soon 1h", "1 h", "1H", "+1h", "1e3ms", "1.h", ".5h", "1h-30m", "-"]) assert.throws(() => parseDuration(text), SyntaxError, JSON.stringify(text));
});

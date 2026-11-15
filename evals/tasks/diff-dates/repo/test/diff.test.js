import test from "node:test";
import assert from "node:assert/strict";
import { diff } from "../src/diff.js";

test("reports a changed value", () => {
  assert.deepEqual(diff({ title: "a" }, { title: "b" }), [{ path: ["title"], kind: "changed", before: "a", after: "b" }]);
});
test("reports an added key", () => {
  assert.deepEqual(diff({}, { done: true }), [{ path: ["done"], kind: "added", after: true }]);
});
test("reports nested changes with their path", () => {
  assert.deepEqual(diff({ owner: { name: "Ana" } }, { owner: { name: "Luis" } }), [{ path: ["owner", "name"], kind: "changed", before: "Ana", after: "Luis" }]);
});

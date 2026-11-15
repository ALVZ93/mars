import test from "node:test";
import assert from "node:assert/strict";
import { normalizePath } from "../src/paths.js";

test("collapses slashes and removes dot segments", () => {
  assert.equal(normalizePath("/a//b/./c"), "/a/b/c");
});
test("resolves parent segments", () => {
  assert.equal(normalizePath("/a/b/../c"), "/a/c");
});

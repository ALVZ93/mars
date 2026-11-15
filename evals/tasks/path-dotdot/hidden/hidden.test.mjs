import test from "node:test";
import assert from "node:assert/strict";
import { normalizePath } from "../src/paths.js";

const cases = (name, table) => test(name, () => { for (const [input, expected] of table) assert.equal(normalizePath(input), expected, JSON.stringify(input)); });

cases("reported case", [["../shared/config.json", "../shared/config.json"]]);
cases("relative paths keep unresolved parents", [["../../a", "../../a"], ["a/../../b", "../b"], ["../a/../..", "../.."], ["./../x", "../x"]]);
cases("absolute paths stop at the root", [["/../a", "/a"], ["/a/../../b", "/b"], ["/..", "/"], ["//", "/"], ["/", "/"]]);
cases("trailing slash is kept", [["a/b/", "a/b/"], ["/a/b//", "/a/b/"], ["a/./b/../", "a/"], ["../", "../"]]);
cases("no trailing slash is added", [["a/b", "a/b"], ["a/b/.", "a/b"], ["a/b/..", "a"]]);
cases("paths that resolve to nothing", [["", "."], [".", "."], ["a/..", "."], ["./", "./"], ["a/../", "./"], ["/a/..", "/"], ["/a/../", "/"]]);
cases("backslashes and dots in names are ordinary", [["a\\..\\b", "a\\..\\b"], ["a/...//b", "a/.../b"], [".hidden/..x", ".hidden/..x"]]);
test("only strings are accepted", () => {
  for (const value of [null, undefined, 42, ["a"], {}]) assert.throws(() => normalizePath(value), TypeError);
});

import test from "node:test";
import assert from "node:assert/strict";
import { toCsv } from "../src/csv.js";

test("writes a simple row", () => {
  assert.equal(toCsv([["id", "name", 3]]), "id,name,3");
});
test("quotes a field that contains the delimiter", () => {
  assert.equal(toCsv([["Madrid, Spain", "x"]]), '"Madrid, Spain",x');
});

import test from "node:test";
import assert from "node:assert/strict";
import { render } from "../src/template.js";

test("replaces a tag", () => {
  assert.equal(render("Hola {{name}}", { name: "Ana" }), "Hola Ana");
});
test("follows dotted paths", () => {
  assert.equal(render("{{user.name}} <{{user.email}}>", { user: { name: "Ana", email: "ana@example.com" } }), "Ana <ana@example.com>");
});
test("a missing value inserts nothing", () => {
  assert.equal(render("[{{nickname}}]", {}), "[]");
});

import test from "node:test";
import assert from "node:assert/strict";
import { render } from "../src/template.js";

test("reported case", () => {
  assert.equal(render("Hola {{ user.name }}", { user: { name: "Ana" } }), "Hola Ana");
});
test("spaces of any amount inside the braces", () => {
  assert.equal(render("{{name}}|{{  name}}|{{name   }}", { name: "x" }), "x|x|x");
});
test("values are HTML-escaped", () => {
  assert.equal(render("<p>{{ text }}</p>", { text: `<b>"Tom" & 'Jerry'</b>` }), "<p>&lt;b&gt;&quot;Tom&quot; &amp; &#39;Jerry&#39;&lt;/b&gt;</p>");
});
test("triple braces insert the value as it is", () => {
  assert.equal(render("{{{ html }}} {{{html}}}", { html: "<i>a & b</i>" }), "<i>a & b</i> <i>a & b</i>");
});
test("0 and false are written", () => {
  assert.equal(render("{{ count }} {{ done }} {{ empty }}", { count: 0, done: false, empty: "" }), "0 false ");
});
test("null, undefined and missing insert nothing", () => {
  assert.equal(render("[{{ a }}][{{ b }}][{{ c }}]", { a: null, b: undefined }), "[][][]");
});
test("looking through missing, null or primitive values is not an error", () => {
  assert.equal(render("[{{ user.address.city }}][{{ gone.x.y }}][{{ name.length }}]", { user: { address: null }, name: "Ana" }), "[][][]");
});
test("only own properties are looked up", () => {
  assert.equal(render("[{{ constructor }}][{{ toString }}][{{ user.hasOwnProperty }}]", { user: {} }), "[][][]");
});
test("names may contain $ and _", () => {
  assert.equal(render("{{ $total }} {{ line_1.qty }}", { $total: 9, line_1: { qty: 2 } }), "9 2");
});
test("an escaped tag is written literally", () => {
  assert.equal(render("Use \\{{ name }} for {{ name }}", { name: "Ana" }), "Use {{ name }} for Ana");
});
test("malformed tags throw a SyntaxError", () => {
  for (const template of ["Hola {{ name", "{{ a b }}", "{{}}", "{{ user..name }}", "{{ .name }}", "{{{ name }}"]) assert.throws(() => render(template, { name: "x", a: 1 }), SyntaxError, template);
});
test("text without tags is unchanged", () => {
  assert.equal(render("a } b { c }} d", {}), "a } b { c }} d");
});

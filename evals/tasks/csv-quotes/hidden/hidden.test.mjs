import test from "node:test";
import assert from "node:assert/strict";
import { toCsv } from "../src/csv.js";

test("reported case", () => {
  assert.equal(toCsv([['Dijo "hola", y se fue']]), '"Dijo ""hola"", y se fue"');
});
test("a quote without a delimiter is still quoted and doubled", () => {
  assert.equal(toCsv([['5" disk', "ok"]]), '"5"" disk",ok');
});
test("line breaks inside a field are quoted", () => {
  assert.equal(toCsv([["a\nb", "c\rd"]]), '"a\nb","c\rd"');
});
test("rows are joined with CRLF and there is no final line break", () => {
  assert.equal(toCsv([["a", "b"], ["c", "d"]]), "a,b\r\nc,d");
});
test("null and undefined are empty, an empty string is quoted", () => {
  assert.equal(toCsv([[null, undefined, "", "x"]]), ',,"",x');
});
test("leading or trailing spaces are quoted", () => {
  assert.equal(toCsv([[" a", "b ", "c d"]]), '" a","b ",c d');
});
test("numbers, booleans, bigints and dates", () => {
  assert.equal(toCsv([[1.5, false, 10n, new Date("2026-03-04T05:06:07.000Z")]]), "1.5,false,10,2026-03-04T05:06:07.000Z");
});
test("custom delimiter", () => {
  assert.equal(toCsv([["a;b", "c,d", 'e"f']], { delimiter: ";" }), '"a;b";c,d;"e""f"');
});
test("invalid delimiters throw a TypeError", () => {
  for (const delimiter of ["", ";;", '"', "\n", "\r"]) assert.throws(() => toCsv([["a"]], { delimiter }), TypeError);
});
test("no rows", () => assert.equal(toCsv([]), ""));

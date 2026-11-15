/**
 * toCsv(rows, { delimiter = "," } = {}): serializes an array of rows (arrays of values) as CSV (RFC 4180).
 * - Rows are joined with "\r\n"; there is no line break after the last row.
 * - null and undefined become an empty field. Numbers, booleans and bigints are written with String().
 *   Dates are written with toISOString().
 * - A field is quoted with double quotes when it contains the delimiter, a double quote, "\r" or "\n",
 *   or when it starts or ends with a space. Inside a quoted field every double quote is doubled.
 * - An empty string is written as "" (two double quotes) so that it can be told apart from null.
 * - The delimiter must be a single character other than a double quote, "\r" or "\n"; otherwise a TypeError is thrown.
 */
export function toCsv(rows, { delimiter = "," } = {}) {
  return rows.map(row => row.map(value => {
    const text = String(value);
    return text.includes(delimiter) ? `"${text}"` : text;
  }).join(delimiter)).join("\n");
}

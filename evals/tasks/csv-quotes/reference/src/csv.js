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
  if (typeof delimiter !== "string" || delimiter.length !== 1 || delimiter === '"' || delimiter === "\r" || delimiter === "\n") throw new TypeError("delimiter must be a single character other than a quote or a line break");
  const field = value => {
    if (value === null || value === undefined) return "";
    const text = value instanceof Date ? value.toISOString() : String(value);
    const quote = text === "" || text.includes(delimiter) || /["\r\n]/.test(text) || text.startsWith(" ") || text.endsWith(" ");
    return quote ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return rows.map(row => row.map(field).join(delimiter)).join("\r\n");
}

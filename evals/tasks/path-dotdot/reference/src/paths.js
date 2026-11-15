/**
 * normalizePath(path): normalizes a "/"-separated path without touching the file system.
 * - Repeated slashes collapse into one, "." segments are removed and "name/.." pairs are resolved.
 * - An absolute path (it starts with "/") never goes above the root: "/../a" is "/a".
 * - A relative path keeps the ".." segments that cannot be resolved: "../../a" stays as it is and "a/../../b" is "../b".
 * - A trailing slash is kept when the input ends with one: "a/b/" stays "a/b/". The root is always "/".
 * - A relative path that resolves to nothing is ".", or "./" when the input ends with a slash. The empty string is ".".
 * - Backslashes are ordinary characters, not separators.
 * - Only strings are accepted; anything else throws a TypeError.
 */
export function normalizePath(path) {
  if (typeof path !== "string") throw new TypeError("path must be a string");
  const absolute = path.startsWith("/");
  const parts = [];
  for (const part of path.split("/")) {
    if (part === "" || part === ".") continue;
    if (part !== "..") parts.push(part);
    else if (parts.length && parts[parts.length - 1] !== "..") parts.pop();
    else if (!absolute) parts.push("..");
  }
  const body = parts.join("/");
  if (absolute) return `/${body}${body && path.endsWith("/") ? "/" : ""}`;
  return `${body || "."}${path.endsWith("/") ? "/" : ""}`;
}

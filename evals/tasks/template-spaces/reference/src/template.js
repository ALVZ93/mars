/**
 * render(template, data): replaces {{ path }} tags with values from `data`.
 * - A path is one or more names joined by dots ("user.name"). Names are made of letters, digits, "_" and "$".
 *   Spaces around the path, inside the braces, are ignored.
 * - {{ path }} inserts the value HTML-escaped: & < > " ' become &amp; &lt; &gt; &quot; &#39;.
 * - {{{ path }}} inserts the value as it is, without escaping.
 * - null, undefined and missing values insert nothing. Looking a name up in a missing, null or primitive value
 *   is a missing value, never an error.
 * - Every other value is inserted with String(): 0 and false are written as "0" and "false".
 * - Only own properties are looked up: "{{ constructor }}" and "{{ toString }}" insert nothing.
 * - "\{{" writes a literal "{{" and what follows is not treated as a tag.
 * - A "{{" without its closing braces, or with anything that is not a path inside, throws a SyntaxError.
 */
const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const PATH = /^\s*([\w$]+(?:\.[\w$]+)*)\s*$/;

export function render(template, data) {
  let output = "";
  let index = 0;
  while (index < template.length) {
    if (template.startsWith("\\{{", index)) { output += "{{"; index += 3; continue; }
    if (!template.startsWith("{{", index)) { output += template[index++]; continue; }
    const raw = template.startsWith("{{{", index);
    const close = raw ? "}}}" : "}}";
    const end = template.indexOf(close, index + close.length);
    if (end === -1) throw new SyntaxError("unclosed tag");
    const match = template.slice(index + close.length, end).match(PATH);
    if (!match) throw new SyntaxError("invalid tag");
    let value = data;
    for (const name of match[1].split(".")) value = value !== null && typeof value === "object" && Object.hasOwn(value, name) ? value[name] : undefined;
    const text = value === null || value === undefined ? "" : String(value);
    output += raw ? text : text.replace(/[&<>"']/g, character => ESCAPES[character]);
    index = end + close.length;
  }
  return output;
}

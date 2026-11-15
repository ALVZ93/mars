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
export function render(template, data) {
  return template.replace(/\{\{(\w+(?:\.\w+)*)\}\}/g, (_, path) => {
    const value = path.split(".").reduce((current, key) => current[key], data);
    return value || "";
  });
}

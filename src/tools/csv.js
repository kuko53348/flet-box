/**
 * @file csv.js
 * @description Read and write CSV without a dependency: quotes, commas and
 * newlines inside a cell survive the round trip.
 */

/**
 * Parse CSV text into rows.
 *
 * A quoted cell may hold the delimiter, a newline or a doubled quote (`""`).
 * A final newline does not create an empty row.
 *
 * @param {string} text
 * @param {Object} [options]
 * @param {string} [options.delimiter=","]
 * @param {boolean} [options.header=false] - Use the first row as keys and return objects.
 * @returns {string[][]|Object[]} Rows (arrays), or records when `header` is on.
 */
export const parseCSV = (text, { delimiter = ",", header = false } = {}) => {
  const source = String(text ?? "");
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (quoted) {
      if (ch === '"') {
        if (source[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
      continue;
    }
    if (ch === '"') {
      quoted = true;
      continue;
    }
    if (ch === delimiter) {
      row.push(cell);
      cell = "";
      continue;
    }
    if (ch === "\r") continue;
    if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      continue;
    }
    cell += ch;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  if (!header) return rows;
  const [head, ...body] = rows;
  if (!head) return [];
  return body.map((cells) =>
    Object.fromEntries(head.map((key, index) => [key, cells[index] ?? ""])),
  );
};

/**
 * Write rows as CSV text.
 *
 * A cell holding the delimiter, a quote or a newline is quoted and its quotes
 * doubled. With no explicit header, objects use their first key order.
 *
 * @param {Array<Array<*>>|Object[]} rows
 * @param {Object} [options]
 * @param {string} [options.delimiter=","]
 * @param {string[]|string|false} [options.header] - Header row (or one name for a single column).
 * @returns {string}
 */
export const toCSV = (rows, { delimiter = ",", header } = {}) => {
  const escape = (value) => {
    const text = value === null || value === undefined ? "" : String(value);
    return text.includes(delimiter) || text.includes('"') || /[\r\n]/.test(text)
      ? '"' + text.replaceAll('"', '""') + '"'
      : text;
  };
  const list = Array.isArray(rows) ? rows : [];
  const lines = [];
  let head = header;
  if (head === undefined && list.length && !Array.isArray(list[0]) && typeof list[0] === "object") {
    head = Object.keys(list[0]);
  }
  if (Array.isArray(head)) lines.push(head.map(escape).join(delimiter));
  else if (typeof head === "string") lines.push(escape(head));
  for (const entry of list) {
    const cells = Array.isArray(entry)
      ? entry
      : Array.isArray(head)
        ? head.map((key) => entry[key])
        : Object.values(entry || {});
    lines.push(cells.map(escape).join(delimiter));
  }
  return lines.join("\n");
};

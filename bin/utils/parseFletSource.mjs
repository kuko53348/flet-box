/**
 * @file parseFletSource.mjs
 * @description
 * First real source-text adapter: parses Flet (Python) source containing
 * `ft.<Widget>(...)` / `page.add(...)` calls into the FletBox declarative IR.
 *
 * It does not execute Python and never guesses an API: the parsed tree is
 * handed to toIr(..., "flet") so every widget/prop is checked against the real
 * FletBox registry. Python event handlers and unsupported expressions become
 * named notes (TODO), never invented JavaScript.
 *
 * Usage: flet-box transpile app.py --from flet-py
 */
import { toIr, ORIGINS } from "./transcodeMap.mjs";

const EVENTS = {
  on_click: "onPress",
  on_change: "onChange",
  on_submit: "onSubmit",
  on_focus: "onFocus",
  on_blur: "onBlur",
  on_hover: "onHover",
  on_scroll: "onScroll",
  on_keyboard_event: "onKeyDown",
};

const TEXT_FIRST = new Set([
  "Text", "ElevatedButton", "TextButton", "FilledButton", "OutlinedButton",
  "FloatingActionButton", "Button", "Checkbox", "Switch", "Radio",
]);

/** Blank out string contents and # comments while preserving every offset. */
const maskCode = (source) => {
  const chars = source.split("");
  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    if (ch === "#") {
      const nl = source.indexOf("\n", i);
      const end = nl < 0 ? source.length : nl;
      for (let j = i; j < end; j++) chars[j] = " ";
      i = end;
      continue;
    }
    if (ch === "'" || ch === '"') {
      const triple = source.slice(i, i + 3) === ch.repeat(3);
      const delim = triple ? ch.repeat(3) : ch;
      for (let k = 0; k < delim.length; k++) chars[i + k] = " ";
      let j = i + delim.length;
      while (j < source.length) {
        if (source[j] === "\\") {
          chars[j] = " ";
          if (j + 1 < source.length) chars[j + 1] = " ";
          j += 2;
          continue;
        }
        if (source.startsWith(delim, j)) {
          for (let k = 0; k < delim.length; k++) chars[j + k] = " ";
          j += delim.length;
          break;
        }
        chars[j] = " ";
        j++;
      }
      i = j;
      continue;
    }
    i++;
  }
  return chars.join("");
};

/** Find the matching ')' for an opening '(' using the masked source. */
const closingParen = (mask, open) => {
  let depth = 0;
  for (let i = open; i < mask.length; i++) {
    if (mask[i] === "(") depth++;
    else if (mask[i] === ")") {
      depth--;
      if (depth === 0) return i;
    }
  }
  throw new Error("unterminated call in Flet source");
};

/** Split a call's argument region on top-level commas. */
const splitArgs = (source, mask, start, end) => {
  const parts = [];
  let depth = 0;
  let partStart = start;
  for (let i = start; i < end; i++) {
    const ch = mask[i];
    if ("([{".includes(ch)) { depth++; continue; }
    if (")]}".includes(ch)) { depth--; continue; }
    if (ch === "," && depth === 0) {
      parts.push(source.slice(partStart, i).trim());
      partStart = i + 1;
    }
  }
  const tail = source.slice(partStart, end).trim();
  if (tail) parts.push(tail);
  return parts.filter(Boolean);
};

/** Read a Python literal at the start of text; returns { value, rest }. */
const readLiteral = (text) => {
  const s = text.trimStart();
  const ch = s[0];
  if (ch === "'" || ch === '"') {
    const triple = s.slice(0, 3) === ch.repeat(3);
    const delim = triple ? ch.repeat(3) : ch;
    let i = delim.length;
    let out = "";
    while (i < s.length) {
      if (s[i] === "\\" && i + 1 < s.length) {
        const next = s[i + 1];
        out += next === "n" ? "\n" : next === "t" ? "\t" : next === "r" ? "\r" : next;
        i += 2;
        continue;
      }
      if (s.startsWith(delim, i)) return { value: out, rest: s.slice(i + delim.length) };
      out += s[i];
      i++;
    }
    throw new Error("unterminated string literal in Flet source");
  }
  const num = /^-?\d+(?:\.\d+)?/.exec(s);
  if (num) return { value: Number(num[0]), rest: s.slice(num[0].length) };
  if (/^True\b/.test(s)) return { value: true, rest: s.slice(4) };
  if (/^False\b/.test(s)) return { value: false, rest: s.slice(5) };
  if (/^None\b/.test(s)) return { value: null, rest: s.slice(4) };
  return null;
};

const literalValue = (text) => {
  const lit = readLiteral(text);
  return lit && !lit.rest.trim() ? lit.value : undefined;
};

/** Call info: { name, args } for a `ft.<Name>(...)` at the given '(' offset. */
const callAt = (source, mask, open) => {
  const close = closingParen(mask, open);
  return { args: splitArgs(source, mask, open + 1, close) };
};

/** Parse one expression (list, nested ft call, literal or opaque expression). */
const parseExpr = (source, mask, text, notes) => {
  const trimmed = text.trim();
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    const innerStart = source.indexOf("[", source.indexOf(trimmed)) + 1;
    const inner = trimmed.slice(1, -1);
    const innerMask = maskCode(inner);
    return {
      kind: "list",
      items: splitArgs(inner, innerMask, 0, inner.length).map((item) =>
        parseExpr(source, mask, item, notes)
      ),
    };
  }
  const lit = literalValue(trimmed);
  if (lit !== undefined) return { kind: "literal", value: lit };
  const ft = /^ft\.([A-Za-z_][A-Za-z0-9_]*)\s*\(/.exec(trimmed);
  if (ft) {
    const offset = source.indexOf(trimmed) + ft[0].length - 1;
    return { kind: "node", node: ftNode(source, mask, ft[1], offset, notes) };
  }
  notes.push("TODO: unsupported Python expression: " + trimmed.replace(/\s+/g, " "));
  return { kind: "opaque", text: trimmed };
};

/** Build a source-shaped Flet IR node from a `ft.<Widget>(...)` call. */
const ftNode = (source, mask, name, open, notes) => {
  const { args } = callAt(source, mask, open);
  const node = { type: name, props: {}, children: [] };
  const addChild = (expr) => {
    if (expr.kind === "node") node.children.push(expr.node);
    else if (expr.kind === "literal") node.children.push({ type: "Text", props: { text: String(expr.value) } });
    else if (expr.kind === "list") expr.items.forEach(addChild);
    else notes.push("TODO: unsupported child expression for " + name + ": " + expr.text);
  };
  for (const arg of args) {
    const kw = /^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*([\s\S]*)$/.exec(arg);
    if (!kw) {
      const expr = parseExpr(source, mask, arg, notes);
      if (expr.kind === "literal" && TEXT_FIRST.has(name)) node.props.text = String(expr.value);
      else addChild(expr);
      continue;
    }
    const key = kw[1];
    if (EVENTS[key]) {
      notes.push("TODO: translate Python handler " + kw[2].replace(/\s+/g, " ") + " (" + name + "." + key + ")");
      node.props[EVENTS[key]] = null;
      continue;
    }
    const expr = parseExpr(source, mask, kw[2], notes);
    if (["controls", "children", "content", "child"].includes(key)) {
      addChild(expr);
    } else if (expr.kind === "literal") {
      node.props[key] = expr.value;
    } else if (expr.kind === "node" || expr.kind === "list") {
      addChild(expr);
    }
  }
  if (!node.children.length) delete node.children;
  return node;
};

/**
 * Parse Flet/Python source into the FletBox declarative IR.
 *
 * @param {string} source - Python source code
 * @returns {{ ir: Object, notes: string[] }}
 */
export const parseFletSource = (source) => {
  if (typeof source !== "string") throw new Error("Flet source must be a string");
  const mask = maskCode(source);
  const notes = [];
  const roots = [];

  const addMatches = /\bpage\.add\s*\(/g;
  let match;
  while ((match = addMatches.exec(mask))) {
    const { args } = callAt(source, mask, match.index + match[0].length - 1);
    for (const arg of args) {
      const expr = parseExpr(source, mask, arg, notes);
      if (expr.kind === "node") roots.push(expr.node);
      else if (expr.kind === "list") expr.items.forEach((item) => {
        if (item.kind === "node") roots.push(item.node);
        else notes.push("TODO: unsupported page.add item: " + item.text);
      });
      else notes.push("TODO: unsupported page.add argument: " + arg.replace(/\s+/g, " "));
    }
  }

  if (!roots.length) {
    const ft = /\bft\.([A-Za-z_][A-Za-z0-9_]*)\s*\(/g;
    while ((match = ft.exec(mask))) {
      roots.push(ftNode(source, mask, match[1], match.index + match[0].length - 1, notes));
      break;
    }
  }
  if (!roots.length) throw new Error("no Flet widget calls found in source");

  const root = roots.length === 1 ? roots[0] : { type: "Column", props: {}, children: roots };
  const ir = toIr({ root }, "flet");
  return { ir, notes };
};

export default parseFletSource;

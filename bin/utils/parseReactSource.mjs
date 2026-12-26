/**
 * @file parseReactSource.mjs
 * @description
 * Parses a static subset of React/React Native JSX source into the FletBox
 * declarative IR. No Babel dependency: a small tag/prop parser that understands
 * the declarative shape (`<View>...</View>`, props, strings, {literals}).
 *
 * It never executes JS and never guesses an API: the parsed tree is handed to
 * toIr(..., "react") so every widget/prop is validated against the real FletBox
 * registry. Handlers and non-literal expressions become named notes (TODO).
 *
 * Usage: flet-box transpile App.jsx --from react-jsx
 */
import { toIr } from "./transcodeMap.mjs";

const EVENTS = new Set([
  "onPress", "onClick", "onChange", "onChangeText", "onValueChange",
  "onSubmit", "onFocus", "onBlur", "onHover", "onScroll", "onKeyDown",
]);

const fail = (m) => { throw new Error(m); };

const skipSpace = (s, i) => { while (i < s.length && /\s/.test(s[i])) i++; return i; };

const readString = (s, i) => {
  const q = s[i];
  if (q !== '"' && q !== "'") return null;
  let out = "";
  i++;
  while (i < s.length && s[i] !== q) {
    if (s[i] === "\\" && i + 1 < s.length) {
      const n = s[i + 1];
      out += n === "n" ? "\n" : n === "t" ? "\t" : n === "r" ? "\r" : n;
      i += 2;
    } else { out += s[i]; i++; }
  }
  if (s[i] !== q) fail("unterminated string in JSX");
  return { value: out, end: i + 1 };
};

const readBraceExpr = (s, i) => {
  // assumes s[i] === '{'
  let depth = 0;
  let out = "";
  while (i < s.length) {
    const ch = s[i];
    if (ch === '"' || ch === "'" || ch === "`") {
      // skip a JS string/template crudely but safely
      const q = ch;
      out += ch; i++;
      while (i < s.length) {
        if (s[i] === "\\") { out += s[i] + (s[i + 1] || ""); i += 2; continue; }
        out += s[i];
        if (s[i] === q) { i++; break; }
        i++;
      }
      continue;
    }
    if (ch === "{") depth++;
    if (ch === "}") { depth--; out += ch; i++; if (depth === 0) return { raw: out.slice(1, -1).trim(), end: i }; continue; }
    out += ch; i++;
  }
  fail("unterminated {...} expression in JSX");
};

const literalFromRaw = (raw) => {
  const t = raw.trim();
  const str = readString(t, 0);
  if (str && str.end === t.length) return { ok: true, value: str.value };
  if (/^-?\d+(?:\.\d+)?$/.test(t)) return { ok: true, value: Number(t) };
  if (t === "true") return { ok: true, value: true };
  if (t === "false") return { ok: true, value: false };
  if (t === "null") return { ok: true, value: null };
  return { ok: false, value: t };
};

const parseTagName = (s, i) => {
  const m = /^[A-Za-z_][A-Za-z0-9_.-]*/.exec(s.slice(i));
  if (!m) return null;
  return { name: m[0], end: i + m[0].length };
};

const parseProps = (s, i, notes, tag) => {
  const props = {};
  while (i < s.length) {
    i = skipSpace(s, i);
    if (s.startsWith("/>", i) || s[i] === ">") return { props, end: i };
    const name = /^[A-Za-z_:$][A-Za-z0-9_.:-]*/.exec(s.slice(i));
    if (!name) { i++; continue; }
    const key = name[0];
    i += key.length;
    i = skipSpace(s, i);
    let value = true;
    if (s[i] === "=") {
      i = skipSpace(s, i + 1);
      if (s[i] === '"' || s[i] === "'") {
        const str = readString(s, i);
        value = str.value; i = str.end;
      } else if (s[i] === "{") {
        const expr = readBraceExpr(s, i);
        const lit = literalFromRaw(expr.raw);
        if (lit.ok) value = lit.value;
        else if (EVENTS.has(key)) {
          notes.push("TODO: translate JS handler " + expr.raw.replace(/\s+/g, " ") + " (" + tag + "." + key + ")");
          value = { __handler: key };
        } else {
          notes.push("TODO: unsupported JSX expression for " + tag + "." + key + ": " + expr.raw.replace(/\s+/g, " "));
          value = undefined;
        }
        i = expr.end;
      } else {
        fail("invalid JSX prop value for " + key);
      }
    }
    if (value !== undefined) props[key] = value;
  }
  return { props, end: i };
};

const parseNode = (s, i, notes) => {
  i = skipSpace(s, i);
  if (s[i] !== "<") return null;
  // fragment <> ... </>
  if (s.startsWith("<>", i)) {
    const inner = parseChildren(s, i + 2, "</>", notes);
    return { node: { __fragment: true, children: inner.children }, end: inner.end };
  }
  if (s.startsWith("</", i)) return null;
  const tag = parseTagName(s, i + 1);
  if (!tag) return null;
  const p = parseProps(s, tag.end, notes, tag.name);
  i = skipSpace(s, p.end);
  if (s.startsWith("/>", i)) {
    return { node: buildNode(tag.name, p.props, [], notes), end: i + 2 };
  }
  if (s[i] !== ">") fail("malformed JSX tag <" + tag.name + ">");
  i++; // '>'
  const inner = parseChildren(s, i, "</" + tag.name, notes);
  return { node: buildNode(tag.name, p.props, inner.children, notes), end: inner.end };
};

const parseChildren = (s, i, closeToken, notes) => {
  const children = [];
  while (i < s.length) {
    if (s.startsWith(closeToken, i)) {
      let j = i + closeToken.length;
      if (closeToken === "</>") return { children, end: j };
      j = skipSpace(s, j);
      if (s[j] !== ">") fail("malformed closing tag near " + closeToken);
      return { children, end: j + 1 };
    }
    if (s[i] === "<") {
      const child = parseNode(s, i, notes);
      if (!child) { // closing tag of parent handled above
        // stray close; let caller handle
        break;
      }
      if (child.node && child.node.__fragment) children.push(...child.node.children);
      else if (child.node) children.push(child.node);
      i = child.end;
      continue;
    }
    if (s[i] === "{") {
      const expr = readBraceExpr(s, i);
      const lit = literalFromRaw(expr.raw);
      if (lit.ok && (typeof lit.value === "string" || typeof lit.value === "number")) {
        const t = String(lit.value);
        if (t.trim()) children.push(t);
      } else {
        notes.push("TODO: unsupported JSX child expression: " + expr.raw.replace(/\s+/g, " "));
      }
      i = expr.end;
      continue;
    }
    // text node
    let j = i;
    while (j < s.length && s[j] !== "<" && s[j] !== "{") j++;
    const text = s.slice(i, j).replace(/\s+/g, " ").trim();
    if (text) children.push(text);
    i = j;
  }
  return { children, end: i };
};

const buildNode = (name, props, children, notes) => {
  const out = { type: name, props: {} };
  for (const [k, v] of Object.entries(props)) {
    if (v && typeof v === "object" && v.__handler) out.props[k] = null;
    else out.props[k] = v;
  }
  // A single plain-text child becomes the text content prop (React/JSX style).
  const onlyText = children.length === 1 && typeof children[0] === "string";
  if (onlyText) {
    if (out.props.children === undefined) out.props.children = children[0];
  } else if (children.length) {
    out.children = children.map((c) => (typeof c === "string" ? { type: "Text", props: { children: c } } : c));
  }
  return out;
};

/**
 * Parse React/JSX source into the FletBox declarative IR.
 * @param {string} source
 * @returns {{ ir: Object, notes: string[] }}
 */
export const parseReactSource = (source) => {
  if (typeof source !== "string") fail("React source must be a string");
  const notes = [];
  // find the first JSX root
  let i = 0;
  let found = null;
  while (i < source.length) {
    const idx = source.indexOf("<", i);
    if (idx < 0) break;
    // skip <=, <<=, comments not needed for jsx subset; try parse
    if (source[idx + 1] === " " || source[idx + 1] === "=") { i = idx + 1; continue; }
    try {
      const parsed = parseNode(source, idx, notes);
      if (parsed && parsed.node) { found = parsed.node; break; }
    } catch { /* keep scanning */ }
    i = idx + 1;
  }
  if (!found) fail("no JSX root found in source");
  let root = found;
  if (root.__fragment) {
    root = root.children.length === 1 ? root.children[0] : { type: "View", props: {}, children: root.children.map((c) => c) };
    // fragment as multiple roots -> View wrapper mapped to Container; better Column
    // but react map uses View->Container; for multi-root use explicit Column node
  }
  // normalize multi-root fragment: if original was fragment with >1 children
  if (found.__fragment && found.children.length > 1) {
    // emit as flet-style root through react? easier: build IR with Column directly
    const irChildren = found.children;
    const mapped = irChildren.map((c) => toIr({ root: c }, "react").root);
    return { ir: { root: { type: "Column", props: {}, children: mapped } }, notes };
  }
  const node = found.__fragment ? found.children[0] : found;
  const ir = toIr({ root: node }, "react");
  return { ir, notes };
};

export default parseReactSource;

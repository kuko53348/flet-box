/**
 * @file parseFlutterSource.mjs
 * @description
 * Parses a static subset of Flutter/Dart widget trees into the FletBox
 * declarative IR. No Dart analyzer: reads Widget(...) constructor calls.
 *
 * Never executes Dart and never guesses an API: the parsed tree is handed to
 * toIr(..., "flutter") for registry validation. Handlers and unsupported
 * expressions become named notes (TODO).
 *
 * Usage: flet-box transpile screen.dart --from flutter-dart
 */
import { toIr } from "./transcodeMap.mjs";

const EVENTS = new Set(["onPressed", "onTap", "onChanged", "onSubmitted", "onLongPress"]);
const fail = (m) => { throw new Error(m); };
const skipSpace = (s, i) => { while (i < s.length && /\s/.test(s[i])) i++; return i; };

const readString = (s, i) => {
  const q = s[i];
  if (q !== '"' && q !== "'") return null;
  const triple = s.slice(i, i + 3) === q.repeat(3);
  const delim = triple ? q.repeat(3) : q;
  let out = ""; i += delim.length;
  while (i < s.length) {
    if (!triple && s[i] === "\n") break;
    if (s[i] === "\\" && i + 1 < s.length) {
      const n = s[i + 1];
      out += n === "n" ? "\n" : n === "t" ? "\t" : n === "r" ? "\r" : n === "'" || n === '"' || n === "\\" ? n : n;
      i += 2; continue;
    }
    if (s.startsWith(delim, i)) return { value: out, end: i + delim.length };
    out += s[i]; i++;
  }
  if (s[i] === q) return { value: out, end: i + 1 };
  fail("unterminated string in Dart source");
};

const readExpr = (s, i) => {
  let depthParen = 0, depthBracket = 0, depthBrace = 0;
  let out = "";
  while (i < s.length) {
    const ch = s[i];
    if (ch === '"' || ch === "'") {
      const str = readString(s, i);
      out += s.slice(i, str.end); i = str.end; continue;
    }
    if (ch === "(") { depthParen++; out += ch; i++; continue; }
    if (ch === "[") { depthBracket++; out += ch; i++; continue; }
    if (ch === "{") { depthBrace++; out += ch; i++; continue; }
    if (ch === ")") { if (depthParen === 0 && depthBracket === 0 && depthBrace === 0) break; depthParen--; out += ch; i++; continue; }
    if (ch === "]") { depthBracket--; out += ch; i++; continue; }
    if (ch === "}") { if (depthBrace === 0) break; depthBrace--; out += ch; i++; continue; }
    if (ch === "," && depthParen === 0 && depthBracket === 0 && depthBrace === 0) break;
    out += ch; i++;
  }
  return { raw: out.trim(), end: i };
};

const literalValue = (raw) => {
  const t = raw.trim();
  const str = readString(t, 0);
  if (str && str.end === t.length) return { ok: true, value: str.value };
  if (/^-?\d+(?:\.\d+)?$/.test(t)) return { ok: true, value: Number(t) };
  if (t === "true") return { ok: true, value: true };
  if (t === "false") return { ok: true, value: false };
  if (t === "null") return { ok: true, value: null };
  return { ok: false, value: t };
};

const splitTopLevel = (s) => {
  const parts = []; let depthP=0, depthB=0, depthBr=0, start=0;
  for (let i=0;i<s.length;i++){
    const ch=s[i];
    if (ch==='"'||ch==="'"){ const st=readString(s,i); i=st.end-1; continue; }
    if (ch==='(') depthP++; else if (ch===')') depthP--;
    else if (ch==='[') depthB++; else if (ch===']') depthB--;
    else if (ch==='{') depthBr++; else if (ch==='}') depthBr--;
    else if (ch===',' && depthP===0 && depthB===0 && depthBr===0){ parts.push(s.slice(start,i).trim()); start=i+1; }
  }
  const tail=s.slice(start).trim(); if (tail) parts.push(tail); return parts;
};

const extractDecoration = (key, raw, node, notes) => {
  const hint = /hintText\s*:\s*(['"])([\s\S]*?)\1/.exec(raw);
  if (hint) node.props.placeholder = hint[2];
  const label = /labelText\s*:\s*(['"])([\s\S]*?)\1/.exec(raw);
  if (label && !node.props.placeholder) node.props.placeholder = label[2];
  if (!hint && !label) notes.push("TODO: unsupported Dart decoration for " + key + ": " + raw.replace(/\s+/g, " ").slice(0, 80));
};

const parseValue = (raw, notes, parent) => {
  const t = raw.trim();
  if (!t) return null;
  const lit = literalValue(t);
  if (lit.ok) return { __lit: lit.value };
  if (t.startsWith("const [") || t.startsWith("[")) {
    const a0 = t.indexOf("["); const a1 = t.lastIndexOf("]");
    if (a0 >= 0 && a1 > a0) {
      const items = splitTopLevel(t.slice(a0 + 1, a1));
      return { __list: items.map((it) => parseValue(it, notes, parent)).filter(Boolean) };
    }
  }
  const wm = /^[A-Z][A-Za-z0-9_]*(?:\.[A-Za-z0-9_]+)?\s*\(/.exec(t);
  if (wm) {
    const w = parseWidgetCall(t, 0, notes);
    if (w) return { __node: w.node };
  }
  return null;
};

const parseWidgetCall = (s, i, notes) => {
  i = skipSpace(s, i);
  const nameM = /^[A-Z][A-Za-z0-9_]*(?:\.[A-Za-z0-9_]+)?/.exec(s.slice(i));
  if (!nameM) return null;
  const name = nameM[0].split(".").pop();
  let j = skipSpace(s, i + nameM[0].length);
  if (s[j] !== "(") return null;
  j++;
  const node = { type: name, props: {}, children: [] };
  const addChild = (expr) => {
    const v = parseValue(expr, notes, name);
    if (!v) { notes.push("TODO: unsupported child expression for " + name + ": " + expr.slice(0, 60).replace(/\s+/g, " ")); return; }
    if (v.__node) node.children.push(v.__node);
    else if (v.__list) v.__list.forEach((it) => { if (it && it.__node) node.children.push(it.__node); });
    else if (typeof v.__lit === "string" || typeof v.__lit === "number") node.children.push({ type: "Text", props: { data: String(v.__lit) } });
  };
  let first = true;
  while (j < s.length) {
    j = skipSpace(s, j);
    if (s[j] === ")") { j++; break; }
    if (s[j] === ",") { j++; continue; }
    const named = /^([a-zA-Z_][A-Za-z0-9_]*)\s*:/.exec(s.slice(j));
    if (named) {
      const key = named[1];
      j += named[0].length;
      j = skipSpace(s, j);
      const expr = readExpr(s, j); j = expr.end;
      if (key === "child" || key === "body") addChild(expr.raw);
      else if (key === "children" || key === "actions") addChild(expr.raw);
      else if (EVENTS.has(key)) {
        notes.push("TODO: translate Dart handler " + expr.raw.replace(/\s+/g, " ") + " (" + name + "." + key + ")");
        node.props[key] = null;
      } else {
        const rawTrim = expr.raw.trim();
        if (/^(InputDecoration|BoxDecoration|EdgeInsets|TextStyle|BorderRadius|Color|Colors\.|Theme\.|IconData|Icons\.)/.test(rawTrim)) {
          extractDecoration(key, expr.raw, node, notes);
        } else {
          const val = parseValue(expr.raw, notes, name);
          if (val && val.__lit !== undefined) node.props[key] = val.__lit;
          else if (val && (val.__node || val.__list)) { /* widget-valued non-child prop: ignore */ }
          else {
            notes.push("TODO: unsupported Dart expression for " + name + "." + key + ": " + expr.raw.replace(/\s+/g, " ").slice(0, 80));
          }
        }
      }
    } else {
      const expr = readExpr(s, j); j = expr.end;
      if (first) {
        const lit = literalValue(expr.raw);
        if (lit.ok && (name === "Text")) node.props.data = String(lit.value);
        else addChild(expr.raw);
      } else {
        addChild(expr.raw);
      }
    }
    first = false;
  }
  if (!node.children.length) delete node.children;
  return { node, end: j };
};

export const parseFlutterSource = (source) => {
  if (typeof source !== "string") fail("Flutter source must be a string");
  const notes = [];
  let idx = source.indexOf("return ");
  let found = null;
  const tryFrom = (from) => {
    for (let i = from; i < source.length; i++) {
      if (/[A-Z]/.test(source[i])) {
        const m = /^[A-Z][A-Za-z0-9_]*\s*\(/.exec(source.slice(i));
        if (m) {
          try { const r = parseWidgetCall(source, i, notes); if (r && r.node) return r; } catch { /* keep scanning */ }
        }
      }
    }
    return null;
  };
  if (idx >= 0) found = tryFrom(idx + 7);
  if (!found) found = tryFrom(0);
  if (!found) fail("no Flutter widget calls found in source");
  const ir = toIr({ root: found.node }, "flutter");
  return { ir, notes };
};

export default parseFlutterSource;

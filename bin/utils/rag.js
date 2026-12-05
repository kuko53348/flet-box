/**
 * @file bin/utils/rag.js
 * @description The local retrieval index: a build, not a service.
 *
 * The index is material for an assistant, never for the app. It lives under
 * `.fletbox/rag/`, which the repository and every generated project ignore, and
 * nothing in `src/` imports it — so it cannot reach the browser bundle, the
 * published package's runtime, or a GitHub push.
 *
 * Two properties make this file worth its size:
 *
 *   • The extractor knows the *shape* of a source, not the framework. It reads
 *     declarations from `.d.ts`/`.js` by brace matching and sections from
 *     Markdown by heading. Not one widget, prop or product name appears below;
 *     a new version of the sources changes the output, never this code.
 *   • The ranker is BM25 in plain JavaScript. No SQLite, no native module, no
 *     new dependency: `engines.node` is 20.9 and a consumer installing the
 *     package must not pay for an index they did not ask to build.
 *
 * The build fails loudly when it extracts nothing it should have found. An
 * empty corpus that exits 0 is worse than an error: the assistant answers from
 * memory and nobody notices the index is a husk.
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));

/** The package this file ships in, used to merge framework material into an app query. */
export const PACKAGE_ROOT = path.resolve(HERE, "..", "..");

/** Bumped when the on-disk index shape changes. */
export const RAG_VERSION = 1;

export const CONFIG_PATH = ".fletbox/rag.json";
export const LOCK_PATH = ".fletbox/rag.lock.json";
export const INDEX_DIR = ".fletbox/rag";
export const INDEX_PATH = ".fletbox/rag/index.json";
export const MANIFEST_PATH = ".fletbox/rag/manifest.json";

const DEFAULT_INCLUDE = ["src", "docs", "skills", "AGENTS.md", "README.md"];
const DEFAULT_EXCLUDE = [
  "node_modules",
  ".git",
  "dist",
  "build",
  "www",
  ".fletbox",
  ".cache",
  ".tmp",
  "coverage",
  "package-lock.json",
  "pnpm-lock.yaml",
  "yarn.lock",
];
const DEFAULT_EXTENSIONS = [".ts", ".js", ".mjs", ".cjs", ".md", ".mdx", ".txt"];

/** A text file larger than this is not documentation; skip it instead of stalling. */
const MAX_FILE_BYTES = 2_000_000;

/* --------------------------------------------------------------------- text */

/**
 * SHA-256 of a string, hex.
 *
 * @param {string} text
 * @returns {string}
 */
export const sha256 = (text) =>
  crypto.createHash("sha256").update(text, "utf8").digest("hex");

/**
 * A canonical JSON string: object keys sorted, recursively, so the same config
 * always hashes the same even if a hand edit reorders it.
 *
 * @param {unknown} value
 * @returns {unknown}
 */
const canonical = (value) => {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    const out = {};
    for (const key of Object.keys(value).sort()) out[key] = canonical(value[key]);
    return out;
  }
  return value;
};

/**
 * @param {unknown} value
 * @returns {string}
 */
const hashJson = (value) => sha256(JSON.stringify(canonical(value)));

/**
 * Read JSON, or `fallback` when the file is missing or unreadable.
 *
 * @template T
 * @param {string} file
 * @param {T} fallback
 * @returns {T|any}
 */
const readJson = (file, fallback) => {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
};

/**
 * @param {string} file
 * @param {unknown} value
 * @param {boolean} [pretty]
 */
const writeJson = (file, value, pretty = true) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(value, null, pretty ? 2 : 0)}\n`, "utf8");
};

/* ------------------------------------------------------------------- config */

/**
 * The configuration an index is built from. Arrays from `overrides` replace the
 * defaults; missing keys are filled in, so an old config keeps working.
 *
 * @param {object} [overrides]
 * @returns {object}
 */
export const defaultConfig = (overrides = {}) => ({
  version: RAG_VERSION,
  include: [...DEFAULT_INCLUDE],
  exclude: [...DEFAULT_EXCLUDE],
  extensions: [...DEFAULT_EXTENSIONS],
  maxChars: 4000,
  layers: ["api", "docs", "code"],
  ...overrides,
});

/**
 * @param {string} root
 * @returns {object}
 */
export const loadConfig = (root) => defaultConfig(readJson(path.join(root, CONFIG_PATH), {}) || {});

/**
 * Add the generated index to a project's `.gitignore`, unless the whole
 * `.fletbox/` tree is already ignored.
 *
 * @param {string} root
 * @returns {string[]} the lines that were added
 */
export const ensureGitignore = (root) => {
  const file = path.join(root, ".gitignore");
  let text = "";
  try {
    text = fs.readFileSync(file, "utf8");
  } catch {
    /* a project without .gitignore gets one */
  }
  const lines = text.split(/\r?\n/).map((line) => line.trim());
  if (lines.includes(".fletbox/") || lines.includes(".fletbox/**")) return [];
  const wanted = [".fletbox/rag/"];
  const missing = wanted.filter((line) => !lines.includes(line));
  if (!missing.length) return [];
  const next = text && !text.endsWith("\n") ? `${text}\n` : text;
  fs.writeFileSync(file, `${next}${missing.join("\n")}\n`, "utf8");
  return missing;
};

/**
 * Add the RAG configuration to an existing project. Idempotent: a `rag.json`
 * that is already there is never overwritten, because it may have been edited.
 *
 * @param {string} root
 * @param {{include?: string[], template?: string, framework?: object, layers?: string[]}} [options]
 * @returns {{created: boolean, config: object, configPath: string, gitignore: string[]}}
 */
export const initRag = (root, options = {}) => {
  const configPath = path.join(root, CONFIG_PATH);
  const created = !fs.existsSync(configPath);
  if (created) {
    const overrides = {
      ...(options.include ? { include : [...options.include] } : {}),
      ...(options.template ? { template : options.template } : {}),
      ...(options.framework ? { framework : options.framework } : {}),
      ...(options.layers ? { layers : [...options.layers] } : {}),
    };
    writeJson(configPath, defaultConfig(overrides));
  }
  return {
    created,
    config: loadConfig(root),
    configPath,
    gitignore: ensureGitignore(root),
  };
};

/* ------------------------------------------------------------------ sources */

/**
 * The relative path with forward slashes, whichever platform built the index.
 *
 * @param {string} root
 * @param {string} absolute
 * @returns {string}
 */
const relativeTo = (root, absolute) => path.relative(root, absolute).split(path.sep).join("/");

/**
 * A path is excluded when any one of its segments, or the whole path, is named.
 *
 * @param {string} rel
 * @param {Set<string>} names
 * @returns {boolean}
 */
const isExcluded = (rel, names) => {
  if (!rel) return false;
  if (names.has(rel)) return true;
  return rel.split("/").some((segment) => names.has(segment));
};

/**
 * Walk the configured sources and return `Map<relativePath, absolutePath>`.
 *
 * @param {string} root
 * @param {object} config
 * @returns {Map<string, string>}
 */
export const walkSources = (root, config = loadConfig(root)) => {
  const names = new Set((config.exclude || []).map((entry) => String(entry).replace(/^\/+|\/+$/g, "")));
  const extensions = new Set(config.extensions || DEFAULT_EXTENSIONS);
  const files = new Map();

  const visit = (absolute) => {
    let stat;
    try {
      stat = fs.statSync(absolute);
    } catch {
      return; // a configured include that this version does not have
    }
    if (stat.isDirectory()) {
      const rel = relativeTo(root, absolute);
      if (rel && isExcluded(rel, names)) return;
      let entries;
      try {
        entries = fs.readdirSync(absolute, { withFileTypes: true });
      } catch {
        return;
      }
      for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
        // Hidden trees are editor state, VCS data or this tool's own output.
        if (entry.name.startsWith(".")) continue;
        visit(path.join(absolute, entry.name));
      }
      return;
    }
    if (!stat.isFile() || stat.size > MAX_FILE_BYTES) return;
    const rel = relativeTo(root, absolute);
    if (isExcluded(rel, names)) return;
    if (!extensions.has(path.extname(absolute))) return;
    files.set(rel, absolute);
  };

  for (const entry of config.include || DEFAULT_INCLUDE) visit(path.resolve(root, entry));
  return files;
};

/* --------------------------------------------------------------- tokenizing */

const TOKEN_RE = /[A-Za-z0-9_$]+/g;

/**
 * Words that carry no signal in a code base and would only dilute the ranker.
 * Kept deliberately short: an aggressive stop list removes the very words a
 * question about a prop ("is it optional?") is made of.
 */
const STOP = new Set(
  (
    "a an and are as at be but by can do does for from has have how i if in into is it its " +
    "of on or that the their there these this to use used using was were what when where which " +
    "who why will with you your"
  ).split(" "),
);

/**
 * Tokenize an identifier the way a question is written: the whole word, then
 * its parts. `onPress` yields `onpress`, `on`, `press`, so a query for either
 * the identifier or the concept finds the same chunk.
 *
 * @param {string} text
 * @returns {string[]}
 */
export const tokenize = (text) => {
  const out = [];
  const matches = String(text || "").match(TOKEN_RE);
  if (!matches) return out;
  for (const raw of matches) {
    const whole = raw.toLowerCase();
    if (whole.length > 1 && !STOP.has(whole)) out.push(whole);
    for (const part of raw.split(/_+/)) {
      const pieces = part
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
        .split(/\s+/);
      for (const piece of pieces) {
        const term = piece.toLowerCase();
        if (term.length > 1 && term !== whole && !STOP.has(term)) out.push(term);
      }
    }
  }
  return out;
};

/* ---------------------------------------------------------------- extraction */

/** A declaration at the start of a line, at any indentation. */
const DECL_RE =
  /^([ \t]*)(?:export[ \t]+(?:default[ \t]+)?)?(?:declare[ \t]+)?(?:async[ \t]+)?(interface|type|class|enum|function|const|let|var)[ \t]+([A-Za-z_$][\w$]*)/gm;

const HEADING_RE = /^(#{1,6})[ \t]+(.+?)[ \t]*$/;

/**
 * Find the end of a balanced `{...}`/`(...)`/`[...]` run, ignoring braces in
 * comments, strings and template literals.
 *
 * @param {string} text
 * @param {number} start index of the opening token
 * @returns {number} index just past the closing token, or `text.length`
 */
const matching = (text, start) => {
  let depth = 0;
  let quote = null;
  let lineComment = false;
  let blockComment = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (lineComment) {
      if (ch === "\n") lineComment = false;
      continue;
    }
    if (blockComment) {
      if (ch === "*" && next === "/") {
        blockComment = false;
        i++;
      }
      continue;
    }
    if (quote) {
      if (ch === "\\") {
        i++;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "/" && next === "/") {
      lineComment = true;
      i++;
      continue;
    }
    if (ch === "/" && next === "*") {
      blockComment = true;
      i++;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === "`") {
      quote = ch;
      continue;
    }
    if (ch === "{" || ch === "(" || ch === "[") depth++;
    else if (ch === "}" || ch === ")" || ch === "]") {
      depth--;
      if (depth === 0) return i + 1;
      if (depth < 0) return i + 1;
    }
  }
  return text.length;
};

/**
 * The end of a statement that may contain balanced sub-expressions but no
 * block: a type alias, a const, a declaration without a body.
 *
 * @param {string} text
 * @param {number} start
 * @returns {number}
 */
const statementEnd = (text, start) => {
  let depth = 0;
  let quote = null;
  let lineComment = false;
  let blockComment = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (lineComment) {
      if (ch === "\n") lineComment = false;
      continue;
    }
    if (blockComment) {
      if (ch === "*" && next === "/") {
        blockComment = false;
        i++;
      }
      continue;
    }
    if (quote) {
      if (ch === "\\") {
        i++;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "/" && next === "/") {
      lineComment = true;
      i++;
      continue;
    }
    if (ch === "/" && next === "*") {
      blockComment = true;
      i++;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === "`") {
      quote = ch;
      continue;
    }
    if (ch === "{" || ch === "(" || ch === "[") depth++;
    else if (ch === "}" || ch === ")" || ch === "]") depth = Math.max(0, depth - 1);
    else if (ch === ";" && depth === 0) return i + 1;
  }
  return text.length;
};

/**
 * The first line of a contiguous comment block immediately above `start`.
 *
 * @param {string} text
 * @param {number} start
 * @returns {number}
 */
const leadingCommentStart = (text, start) => {
  let cursor = start;
  let candidate = start;
  while (cursor > 0) {
    let lineStart = cursor - 1;
    while (lineStart > 0 && text[lineStart - 1] !== "\n") lineStart--;
    const line = text.slice(lineStart, cursor).trim();
    if (line.startsWith("//") || line.startsWith("*") || line.startsWith("/*") || line.endsWith("*/")) {
      candidate = lineStart;
      cursor = lineStart;
      continue;
    }
    break;
  }
  return candidate;
};

/**
 * @param {string} text
 * @param {number} start
 * @param {string} kind
 * @returns {number}
 */
const declarationEnd = (text, start, kind) => {
  if (kind === "interface" || kind === "class" || kind === "enum") {
    const open = text.indexOf("{", start);
    return open >= 0 ? matching(text, open) : statementEnd(text, start);
  }
  if (kind === "function") {
    const open = text.indexOf("{", start);
    const semi = text.indexOf(";", start);
    if (open >= 0 && (semi < 0 || open < semi)) return matching(text, open);
    return semi >= 0 ? semi + 1 : statementEnd(text, start);
  }
  return statementEnd(text, start);
};

/**
 * Split a chunk on line boundaries when it exceeds the configured size.
 *
 * @param {string} text
 * @param {number} maxChars
 * @returns {string[]}
 */
const splitLong = (text, maxChars) => {
  if (text.length <= maxChars) return [text];
  const out = [];
  let current = "";
  for (const line of text.split("\n")) {
    if (line.length > maxChars) {
      if (current) {
        out.push(current);
        current = "";
      }
      for (let i = 0; i < line.length; i += maxChars) out.push(line.slice(i, i + maxChars));
      continue;
    }
    if (current && current.length + line.length + 1 > maxChars) {
      out.push(current);
      current = "";
    }
    current = current ? `${current}\n${line}` : line;
  }
  if (current) out.push(current);
  return out.filter((part) => part.trim());
};

/**
 * Line starts, for turning an offset into a 1-based line number.
 *
 * @param {string} text
 * @returns {number[]}
 */
const lineStarts = (text) => {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === "\n") starts.push(i + 1);
  return starts;
};

/**
 * @param {number[]} starts
 * @param {number} offset
 * @returns {number}
 */
const lineAt = (starts, offset) => {
  let low = 0;
  let high = starts.length - 1;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    if (starts[mid] <= offset) low = mid;
    else high = mid - 1;
  }
  return low + 1;
};

/**
 * The language a file is read as.
 *
 * @param {string} absolute
 * @returns {"ts"|"js"|"md"|"text"}
 */
const languageOf = (absolute) => {
  const name = absolute.toLowerCase();
  if (name.endsWith(".d.ts") || name.endsWith(".ts")) return "ts";
  if (name.endsWith(".js") || name.endsWith(".mjs") || name.endsWith(".cjs")) return "js";
  if (name.endsWith(".md") || name.endsWith(".mdx")) return "md";
  return "text";
};

/**
 * Declarations from a typed or plain JS source. `ts` accepts the two-space
 * indentation a `declare module` wrapper adds; `js` accepts only top level.
 *
 * @param {string} text
 * @param {string} rel
 * @param {number} maxChars
 * @param {"ts"|"js"} lang
 * @returns {object[]|null} null when the file has no recognisable declaration
 */
const extractDeclarations = (text, rel, maxChars, lang) => {
  const starts = lineStarts(text);
  const matches = [];
  DECL_RE.lastIndex = 0;
  let match;
  while ((match = DECL_RE.exec(text))) {
    const indent = match[1].length;
    if (lang === "ts" ? indent > 2 : indent !== 0) continue;
    matches.push({ index: match.index, kind: match[2], symbol: match[3] });
  }
  if (!matches.length) return null;

  const chunks = [];
  for (const declaration of matches) {
    const start = leadingCommentStart(text, declaration.index);
    const end = declarationEnd(text, declaration.index, declaration.kind);
    const raw = text.slice(start, end).trim();
    if (!raw) continue;
    let offset = 0;
    // A declaration is more useful whole: the signature and the body answer
    // different halves of the same question. Split only when it is genuinely
    // large, and let a doc section keep the smaller cap.
    for (const part of splitLong(raw, maxChars * 2)) {
      const found = raw.indexOf(part, offset);
      const partStart = found >= 0 ? found : offset;
      offset = partStart + part.length;
      const absoluteStart = start + partStart;
      chunks.push({
        path: rel,
        kind: `decl:${declaration.kind}`,
        symbol: declaration.symbol,
        heading: null,
        lang,
        startLine: lineAt(starts, absoluteStart),
        endLine: lineAt(starts, Math.max(absoluteStart, absoluteStart + part.length - 1)),
        text: part,
      });
    }
  }
  return chunks;
};

/**
 * One chunk per Markdown heading, body included.
 *
 * @param {string} text
 * @param {string} rel
 * @param {number} maxChars
 * @returns {object[]}
 */
const extractMarkdown = (text, rel, maxChars) => {
  const lines = text.split("\n");
  const chunks = [];
  let current = null;

  const flush = () => {
    if (!current) return;
    const body = current.lines.join("\n").trim();
    if (!body) {
      current = null;
      return;
    }
    for (const part of splitLong(body, maxChars)) {
      const at = body.indexOf(part);
      const lineOffset = at > 0 ? body.slice(0, at).split("\n").length - 1 : 0;
      chunks.push({
        path: rel,
        kind: "doc",
        symbol: null,
        heading: current.heading,
        lang: "md",
        startLine: current.startLine + lineOffset,
        endLine: current.startLine + lineOffset + part.split("\n").length - 1,
        text: part,
      });
    }
    current = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const heading = HEADING_RE.exec(lines[i]);
    if (heading) {
      flush();
      current = { heading: heading[2].trim(), lines: [lines[i]], startLine: i + 1 };
    } else if (current) {
      current.lines.push(lines[i]);
    } else {
      current = { heading: null, lines: [lines[i]], startLine: i + 1 };
    }
  }
  flush();
  return chunks;
};

/**
 * Paragraph windows for a file that has neither declarations nor headings.
 *
 * @param {string} text
 * @param {string} rel
 * @param {number} maxChars
 * @returns {object[]}
 */
const extractText = (text, rel, maxChars) => {
  const chunks = [];
  let buffer = "";
  let offset = 0;
  let start = 0;
  for (const paragraph of text.split(/\n\s*\n/)) {
    const index = text.indexOf(paragraph, offset);
    const paragraphStart = index >= 0 ? index : offset;
    if (buffer && buffer.length + paragraph.length + 2 > maxChars) {
      chunks.push({ text: buffer, startLine: lineAt(lineStarts(text), start), endLine: lineAt(lineStarts(text), paragraphStart) });
      buffer = "";
    }
    if (!buffer) start = paragraphStart;
    buffer = buffer ? `${buffer}\n\n${paragraph}` : paragraph;
    offset = paragraphStart + paragraph.length;
  }
  if (buffer.trim()) {
    chunks.push({ text: buffer, startLine: lineAt(lineStarts(text), start), endLine: lineAt(lineStarts(text), text.length - 1) });
  }
  return chunks.map((chunk) => ({
    path: rel,
    kind: "text",
    symbol: null,
    heading: null,
    lang: "text",
    startLine: chunk.startLine,
    endLine: chunk.endLine,
    text: chunk.text.trim(),
  }));
};

/**
 * Turn one file into chunks. Returns `{chunks, declarations}` so the build can
 * prove a declaration-bearing file really produced declarations.
 *
 * @param {string} text
 * @param {string} rel
 * @param {number} maxChars
 * @returns {{chunks: object[], declarations: number}}
 */
export const extractFile = (text, rel, maxChars = 4000) => {
  const lang = languageOf(rel);
  if (lang === "md") return { chunks: extractMarkdown(text, rel, maxChars), declarations: 0 };
  if (lang === "text") return { chunks: extractText(text, rel, maxChars), declarations: 0 };
  const declarations = extractDeclarations(text, rel, maxChars, lang);
  if (declarations) return { chunks: declarations, declarations: declarations.length };
  return { chunks: extractText(text, rel, maxChars), declarations: 0 };
};

/* --------------------------------------------------------------------- BM25 */

const K1 = 1.5;
const B = 0.75;

/**
 * Inverted index and document lengths.
 *
 * @param {object[]} docs
 * @returns {{postings: object, docLen: number[], avgdl: number}}
 */
const buildPostings = (docs) => {
  const postings = Object.create(null);
  const docLen = new Array(docs.length).fill(0);

  for (let id = 0; id < docs.length; id++) {
    const doc = docs[id];
    const frequencies = new Map();
    const add = (value, weight) => {
      for (const term of tokenize(value)) frequencies.set(term, (frequencies.get(term) || 0) + weight);
    };
    add(doc.text, 1);
    // A symbol or heading is the strongest signal a question has: repeat it so
    // BM25 ranks the declaration above a prose mention of the same word.
    add(`${doc.symbol || ""} ${doc.heading || ""}`, 3);
    add(doc.path, 2);
    let length = 0;
    for (const [term, frequency] of frequencies) {
      length += frequency;
      (postings[term] ||= []).push(id, frequency);
    }
    docLen[id] = length;
  }

  const total = docLen.reduce((sum, value) => sum + value, 0);
  return { postings, docLen, avgdl: total / Math.max(1, docLen.length) };
};

/**
 * Build an index in memory without writing anything.
 *
 * @param {string} root
 * @param {object} [config]
 * @returns {{index: object, stats: object}}
 */
export const buildIndexData = (root, config = loadConfig(root)) => {
  const sources = walkSources(root, config);
  const sourceHashes = {};
  const docs = [];
  const seen = new Set();
  const stats = { files: 0, bytes: 0, chunks: 0, declarations: 0, byKind: {} };

  for (const [rel, absolute] of sources) {
    let text;
    try {
      text = fs.readFileSync(absolute, "utf8");
    } catch {
      continue;
    }
    sourceHashes[rel] = sha256(text);
    stats.files += 1;
    stats.bytes += Buffer.byteLength(text, "utf8");

    const extracted = extractFile(text, rel, config.maxChars || 4000);
    stats.declarations += extracted.declarations;
    for (const chunk of extracted.chunks) {
      const body = chunk.text.trim();
      if (!body) continue;
      const digest = sha256(body);
      if (seen.has(digest)) continue; // the same section pasted into two guides
      seen.add(digest);
      const doc = { ...chunk, text: body, hash: digest.slice(0, 16) };
      doc.id = docs.length;
      docs.push(doc);
      stats.byKind[doc.kind] = (stats.byKind[doc.kind] || 0) + 1;
    }
  }

  const hasTypes = Object.keys(sourceHashes).some((rel) => rel.endsWith(".ts"));
  if (!docs.length) {
    throw new Error(
      `extracted 0 chunks from ${stats.files} file(s) — the configured sources are empty or unreadable`,
    );
  }
  if (hasTypes && stats.declarations === 0) {
    throw new Error(
      "found .ts sources but extracted 0 declarations — the declaration structure was not recognised",
    );
  }
  const hasMarkdown = Object.keys(sourceHashes).some((rel) => /\.(md|mdx)$/i.test(rel));
  const markdownChunks = docs.filter((doc) => /\.(md|mdx)$/i.test(doc.path)).length;
  if (hasMarkdown && markdownChunks === 0) {
    throw new Error("found Markdown sources but extracted 0 sections — the files are empty");
  }

  const { postings, docLen, avgdl } = buildPostings(docs);
  stats.chunks = docs.length;

  const index = {
    schema: RAG_VERSION,
    builtAt: new Date().toISOString(),
    root: path.basename(path.resolve(root)),
    configHash: hashJson(config),
    sourceHashes,
    chunkCount: docs.length,
    avgdl,
    docLen,
    postings,
    docs,
  };

  return { index, stats };
};

/**
 * Build, write and lock an index.
 *
 * The index and manifest are local material (ignored by git). The lock is the
 * small file a project commits so `rag verify` can prove the material is not
 * older than the sources — without needing the index itself, which a fresh
 * clone does not have.
 *
 * @param {string} root
 * @param {{config?: object}} [options]
 * @returns {object} a summary safe to print or serialise
 */
export const buildIndex = (root, options = {}) => {
  const started = Date.now();
  const config = options.config || loadConfig(root);
  const { index, stats } = buildIndexData(root, config);
  const serialized = JSON.stringify(index);
  const indexHash = sha256(serialized);

  const indexFile = path.join(root, INDEX_PATH);
  const manifestFile = path.join(root, MANIFEST_PATH);
  const lockFile = path.join(root, LOCK_PATH);

  fs.mkdirSync(path.dirname(indexFile), { recursive: true });
  fs.writeFileSync(indexFile, serialized, "utf8");

  const manifest = {
    schema: RAG_VERSION,
    builtAt: index.builtAt,
    root: index.root,
    configHash: index.configHash,
    indexHash,
    chunkCount: index.chunkCount,
    files: stats.files,
    bytes: stats.bytes,
    byKind: stats.byKind,
    framework: config.framework || null,
  };
  writeJson(manifestFile, manifest);

  const lock = {
    schema: RAG_VERSION,
    builtAt: index.builtAt,
    configHash: index.configHash,
    indexHash,
    chunkCount: index.chunkCount,
    framework: config.framework || null,
    sourceHashes: index.sourceHashes,
  };
  writeJson(lockFile, lock);

  memoryCache.clear();
  return {
    root: path.resolve(root),
    indexFile,
    manifestFile,
    lockFile,
    indexHash,
    chunkCount: index.chunkCount,
    files: stats.files,
    bytes: stats.bytes,
    declarations: stats.declarations,
    byKind: stats.byKind,
    bytesWritten: Buffer.byteLength(serialized, "utf8"),
    durationMs: Date.now() - started,
  };
};

/* -------------------------------------------------------------------- query */

const indexCache = new Map();
const memoryCache = new Map();

/**
 * Load the built index, cached until the file changes on disk.
 *
 * @param {string} root
 * @returns {object|null}
 */
export const loadIndex = (root) => {
  const file = path.join(root, INDEX_PATH);
  let stamp;
  try {
    const stat = fs.statSync(file);
    stamp = `${file}:${stat.mtimeMs}:${stat.size}`;
  } catch {
    return null;
  }
  if (indexCache.has(stamp)) return indexCache.get(stamp);
  try {
    const index = JSON.parse(fs.readFileSync(file, "utf8"));
    indexCache.set(stamp, index);
    return index;
  } catch {
    return null;
  }
};

/**
 * The index for a root: the built file when it exists, otherwise an in-memory
 * build so a query works before the first `rag build` (and inside a published
 * package that correctly ships no material).
 *
 * @param {string} root
 * @param {object} [config]
 * @returns {object}
 */
export const indexFor = (root, config = loadConfig(root)) => {
  const loaded = loadIndex(root);
  if (loaded) return loaded;
  const key = `${path.resolve(root)}\u0000${hashJson(config)}`;
  if (memoryCache.has(key)) return memoryCache.get(key);
  const { index } = buildIndexData(root, config);
  memoryCache.set(key, index);
  return index;
};

/**
 * Rank the index against a query.
 *
 * @param {object} index
 * @param {string} query
 * @param {{k?: number}} [options]
 * @returns {object[]}
 */
export const queryIndex = (index, query, { k = 8 } = {}) => {
  if (!index || !Array.isArray(index.docs) || !index.docs.length) return [];
  const terms = [...new Set(tokenize(query))];
  if (!terms.length) return [];

  const scores = new Map();
  const matches = new Map();
  const total = index.docs.length;
  const average = index.avgdl || 1;

  for (const term of terms) {
    const flat = index.postings && index.postings[term];
    if (!Array.isArray(flat) || !flat.length) continue;
    const df = flat.length / 2;
    const idf = Math.log(1 + (total - df + 0.5) / (df + 0.5));
    for (let i = 0; i < flat.length; i += 2) {
      const id = flat[i];
      const frequency = flat[i + 1];
      const length = index.docLen[id] || 1;
      const score =
        idf * ((frequency * (K1 + 1)) / (frequency + K1 * (1 - B + (B * length) / average)));
      scores.set(id, (scores.get(id) || 0) + score);
      matches.set(id, (matches.get(id) || 0) + 1);
    }
  }

  const exact = new Set((String(query).match(TOKEN_RE) || []).map((token) => token.toLowerCase()));
  const hits = [];
  for (const [id, base] of scores) {
    const doc = index.docs[id];
    let score = base + (matches.get(id) || 0) * 0.15;
    if (doc.symbol && exact.has(doc.symbol.toLowerCase())) score += 6;
    if (doc.heading) {
      const heading = doc.heading.toLowerCase();
      for (const token of exact) {
        if (heading.includes(token)) {
          score += 1;
          break;
        }
      }
    }
    hits.push({ ...doc, score });
  }

  hits.sort(
    (a, b) =>
      b.score - a.score ||
      String(a.path).localeCompare(String(b.path)) ||
      (a.startLine || 0) - (b.startLine || 0),
  );
  return hits.slice(0, Math.max(1, Number(k) || 8));
};

/**
 * A one-line-ish excerpt around the first query term, for printing.
 *
 * @param {object} hit
 * @param {string} query
 * @param {number} [max]
 * @returns {string}
 */
export const snippetFor = (hit, query, max = 320) => {
  const text = String(hit.text || "").replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  // A declaration is read from its signature down; a doc section is read
  // around the word that matched. Centring a code chunk on an arbitrary term
  // shows the middle of a body and hides the only line that names the symbol.
  if (String(hit.kind || "").startsWith("decl:")) return `${text.slice(0, max)}…`;
  const lower = text.toLowerCase();
  let at = -1;
  for (const term of new Set(tokenize(query))) {
    const index = lower.indexOf(term);
    if (index >= 0 && (at < 0 || index < at)) at = index;
  }
  if (at < 0) return `${text.slice(0, max)}…`;
  const start = Math.max(0, at - Math.floor(max / 3));
  const prefix = start > 0 ? "…" : "";
  const suffix = start + max < text.length ? "…" : "";
  return `${prefix}${text.slice(start, start + max)}${suffix}`;
};

/**
 * Search one root. `appOnly` keeps a project query to its own material.
 *
 * @param {string} root
 * @param {string} query
 * @param {{k?: number, appOnly?: boolean}} [options]
 * @returns {object[]} hits with a `scope` of `"app"` or `"framework"`
 */
export const search = (root, query, { k = 8, appOnly = false } = {}) => {
  const own = queryIndex(indexFor(root), query, { k }).map((hit) => ({ ...hit, scope: "app" }));
  if (appOnly || path.resolve(root) === PACKAGE_ROOT) return own;

  // An app index knows the app; it does not know the framework's prose. Merge
  // the package's own material so one question can find both, without copying
  // a byte of it into the project.
  let framework = [];
  try {
    framework = queryIndex(indexFor(PACKAGE_ROOT), query, { k }).map((hit) => ({
      ...hit,
      scope: "framework",
    }));
  } catch {
    /* a package without searchable sources still answers from the app */
  }

  const seen = new Set();
  const merged = [];
  for (const hit of [...own, ...framework]) {
    const key = `${hit.path}\u0000${hit.startLine || 0}\u0000${hit.hash || ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(hit);
  }
  merged.sort((a, b) => b.score - a.score);
  return merged.slice(0, Math.max(1, Number(k) || 8));
};

/* ------------------------------------------------------------------- verify */

/**
 * Compare the sources with the lock.
 *
 * The index itself is optional here: it is git-ignored and a fresh clone has
 * none. The lock is what a project commits, so CI can fail on a stale lock
 * without rebuilding the index first.
 *
 * @param {string} root
 * @param {{config?: object}} [options]
 * @returns {object}
 */
export const verifyIndex = (root, options = {}) => {
  const config = options.config || loadConfig(root);
  const lockFile = path.join(root, LOCK_PATH);
  const lock = readJson(lockFile, null);
  if (!lock) {
    return {
      ok: false,
      reasons: [`no ${LOCK_PATH} — run \`flet-box rag build\``],
      added: [],
      removed: [],
      changed: [],
      indexState: "missing",
      lock: null,
    };
  }

  const reasons = [];
  const configHash = hashJson(config);
  if (lock.configHash && lock.configHash !== configHash) {
    reasons.push("the RAG configuration changed since the last build");
  }

  const current = {};
  for (const [rel, absolute] of walkSources(root, config)) {
    try {
      current[rel] = sha256(fs.readFileSync(absolute, "utf8"));
    } catch {
      /* an unreadable file is a removed file, and the diff says so */
    }
  }
  const locked = lock.sourceHashes || {};
  const added = Object.keys(current).filter((rel) => !locked[rel]).sort();
  const removed = Object.keys(locked).filter((rel) => !current[rel]).sort();
  const changed = Object.keys(current)
    .filter((rel) => locked[rel] && locked[rel] !== current[rel])
    .sort();
  if (added.length) reasons.push(`${added.length} source file(s) added since the last build`);
  if (removed.length) reasons.push(`${removed.length} source file(s) removed since the last build`);
  if (changed.length) reasons.push(`${changed.length} source file(s) changed since the last build`);

  let indexState = "missing";
  const indexFile = path.join(root, INDEX_PATH);
  if (fs.existsSync(indexFile)) {
    const digest = sha256(fs.readFileSync(indexFile, "utf8"));
    if (lock.indexHash && lock.indexHash !== digest) {
      indexState = "stale";
      reasons.push("the index file does not match the lock — rebuild it");
    } else {
      indexState = "ok";
    }
  }

  return {
    ok: reasons.length === 0,
    reasons,
    added,
    removed,
    changed,
    indexState,
    lock,
  };
};

/* ------------------------------------------------------------------- status */

/**
 * What this project has, without building or writing anything.
 *
 * @param {string} root
 * @returns {object}
 */
export const ragStatus = (root) => {
  const configFile = path.join(root, CONFIG_PATH);
  const lockFile = path.join(root, LOCK_PATH);
  const indexFile = path.join(root, INDEX_PATH);
  const config = loadConfig(root);
  const lock = readJson(lockFile, null);
  let index = { exists: false, bytes: 0, chunks: 0 };
  try {
    const stat = fs.statSync(indexFile);
    index = {
      exists: true,
      bytes: stat.size,
      chunks: readJson(indexFile, { chunkCount: 0 }).chunkCount || 0,
    };
  } catch {
    /* not built yet */
  }
  return {
    root: path.resolve(root),
    configured: fs.existsSync(configFile),
    configPath: configFile,
    config,
    lock: lock
      ? {
          builtAt : lock.builtAt,
          chunkCount: lock.chunkCount,
          files: Object.keys(lock.sourceHashes || {}).length,
          framework: lock.framework || null,
        }
      : null,
    index,
  };
};

/**
 * Version and declaration hash of a package, for the config's `framework`
 * field. No product name is assumed: it reads `package.json` and the entry
 * declaration the package itself points at, or `src/index.d.ts` by convention.
 *
 * @param {string} [packageRoot]
 * @returns {{version: string, apiHash: string|null}}
 */
export const frameworkFingerprint = (packageRoot = PACKAGE_ROOT) => {
  let version = "unknown";
  try {
    version = JSON.parse(fs.readFileSync(path.join(packageRoot, "package.json"), "utf8")).version || "unknown";
  } catch {
    /* a package without a manifest still gets a fingerprint of its sources */
  }
  const api = path.join(packageRoot, "src", "index.d.ts");
  const apiHash = fs.existsSync(api) ? `sha256:${sha256(fs.readFileSync(api, "utf8"))}` : null;
  return { version, apiHash };
};

export default {
  buildIndex,
  buildIndexData,
  ensureGitignore,
  extractFile,
  frameworkFingerprint,
  indexFor,
  initRag,
  loadConfig,
  loadIndex,
  queryIndex,
  ragStatus,
  search,
  snippetFor,
  tokenize,
  verifyIndex,
  walkSources,
};

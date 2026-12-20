/**
 * @file fletboxModule.js
 * @description The FletBox module as a value: read the widget call tree,
 * print it back in the canonical format the CLI writes.
 */
import { tokenize } from "./jsTokenize.js";
import { formatCode } from "./jsFormat.js";

/** Tidy the joined argument tokens into readable source. */
const joinArgs = (tokens) =>
  tokens
    .map((token) => token.text)
    .join(" ")
    .replace(/\s+([,;:)\]])/g, "$1")
    .replace(/([([{])\s+/g, "$1")
    .trim();

/**
 * Parse a FletBox module into its call tree.
 *
 * Every identifier directly followed by "(" is a call; a call opened inside
 * another one is its child. The result keeps the source (the printer needs it)
 * and the tree, with each call carrying its name, line and the argument text.
 *
 * @param {string} source
 * @returns {{ source: string, calls: Array<{ name: string, line: number, args: string, children: Array }> }}
 */
export const parseFletBoxModule = (source) => {
  const text = String(source ?? "");
  const tokens = tokenize(text);
  const calls = [];
  const stack = [];

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const open = tokens[i + 1];
    if (token.kind === "ident" && open && open.text === "(") {
      const parent = stack.length ? stack[stack.length - 1].call : null;
      const call = { name: token.text, line: token.line, args: "", children: [] };
      if (parent) parent.children.push(call);
      else calls.push(call);
      stack.push({ call, depth: 1, argTokens: [] });
      i++; // the "(" is consumed here
      continue;
    }
    if (!stack.length) continue;
    const top = stack[stack.length - 1];
    if (token.text === "(" || token.text === "{" || token.text === "[") {
      top.depth++;
      top.argTokens.push(token);
      continue;
    }
    if (token.text === ")" || token.text === "}" || token.text === "]") {
      top.depth--;
      if (top.depth === 0) {
        top.call.args = joinArgs(top.argTokens);
        stack.pop();
        continue;
      }
      top.argTokens.push(token);
      continue;
    }
    top.argTokens.push(token);
  }

  return { source: text, calls };
};

/**
 * Print a parsed module (or a source string) in the canonical format.
 *
 * @param {{ source: string }|string} module
 * @returns {string}
 */
export const printFletBoxModule = (module) =>
  formatCode(
    typeof module === "string" ? module : (module && module.source) || "",
  );

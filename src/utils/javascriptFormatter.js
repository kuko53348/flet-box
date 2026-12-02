/**
 * Small dependency-free formatter focused on consistent JavaScript indentation.
 * It leaves tokens and spacing untouched, while ignoring brackets inside
 * strings and comments so formatting cannot rewrite the program's contents.
 */
const scanStructure = (source, previous = {}) => {
  let depth = previous.depth || 0;
  let quote = previous.quote || "";
  let escaped = Boolean(previous.escaped);
  let blockComment = Boolean(previous.blockComment);
  let lineComment = false;

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];

    if (lineComment) {
      if (char === "\n") lineComment = false;
      continue;
    }
    if (blockComment) {
      if (char === "*" && next === "/") {
        blockComment = false;
        index += 1;
      }
      continue;
    }
    if (quote) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === quote) quote = "";
      else if (char === "\n" && quote !== "`") quote = "";
      continue;
    }
    if (char === "/" && next === "/") {
      lineComment = true;
      index += 1;
      continue;
    }
    if (char === "/" && next === "*") {
      blockComment = true;
      index += 1;
      continue;
    }
    if (char === "'" || char === '"' || char === "`") {
      quote = char;
      continue;
    }
    if (char === "{" || char === "[") depth += 1;
    else if (char === "}" || char === "]") depth = Math.max(0, depth - 1);
  }

  return { depth, quote, escaped, blockComment };
};

/** Returns the current curly/square nesting depth before a source offset. */
export const javascriptIndentDepthAt = (source, offset = source.length) =>
  scanStructure(String(source).slice(0, offset)).depth;

/** Reindents JavaScript with two-space levels without changing its tokens. */
export const formatJavaScriptIndentation = (source, indentSize = 2) => {
  const size = Math.max(1, Math.min(8, Number(indentSize) || 2));
  const state = { depth: 0, quote: "", escaped: false, blockComment: false };
  const lines = String(source).split("\n");

  return lines.map((line) => {
    if (state.quote === "`") {
      Object.assign(state, scanStructure(line + "\n", state));
      return line;
    }
    const content = line.trim().replace(/[\t ]+$/g, "");
    if (!content) {
      Object.assign(state, scanStructure(line + "\n", state));
      return "";
    }

    let closingCount = 0;
    if (!state.quote && !state.blockComment) {
      while (content[closingCount] === "}" || content[closingCount] === "]") {
        closingCount += 1;
      }
    }
    const level = Math.max(0, state.depth - closingCount);
    const formatted = " ".repeat(level * size) + content;
    Object.assign(state, scanStructure(line + "\n", state));
    return formatted;
  }).join("\n");
};

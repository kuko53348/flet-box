// tools/border.js

import { resolveReactive } from "../widget-factory/reactiveValue.js";

/**
 * Generate a CSS border shorthand string.
 *
 * Converts individual border parameters into the `border` CSS shorthand so
 * callers don't have to concatenate strings manually. Accepts either a number
 * (auto-suffixed with `"px"`) or a pre-formatted string for `width`.
 *
 * @param {number|string} [width=1] - Border width. Numbers are treated as pixels;
 *   strings are used as-is (e.g. `"0.5rem"`, `"thin"`).
 * @param {string} [style="solid"] - Border style — any valid CSS border-style keyword
 *   (`"solid"`, `"dashed"`, `"dotted"`, `"double"`, `"none"`, etc.)
 * @param {string} [color] - Border color — any valid CSS color value.
 *   Optional: omitted, the shorthand carries no color and CSS falls back to
 *   currentColor.
 * @returns {string} CSS border shorthand value
 *
 * @example
 * border(1, 'solid', '#ccc')      // "1px solid #ccc"
 * border(2, 'dashed', 'red')      // "2px dashed red"
 * border('0.5rem', 'dotted', 'var(--outline)') // "0.5rem dotted var(--outline)"
 */
export const border = (widthInput = 1, styleInput = "solid", colorInput) => {
  const rawWidth = resolveReactive(widthInput);
  const rawStyle = resolveReactive(styleInput);
  const color = resolveReactive(colorInput);
  const width =
    rawWidth === null || rawWidth === undefined || typeof rawWidth === "boolean"
      ? 1
      : rawWidth;
  const style =
    rawStyle === null || rawStyle === undefined || rawStyle === "" ? "solid" : String(rawStyle);
  const widthStr =
    typeof width === "number" ? `${Number.isFinite(width) ? width : 1}px` : String(width);
  // No color argument: omit it (CSS falls back to currentColor) instead of
  // emitting the literal text "undefined" into the shorthand.
  return color ? `${widthStr} ${style} ${color}` : `${widthStr} ${style}`;
};

export default border;

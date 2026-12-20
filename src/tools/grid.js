// tools/grid.js
import { resolveReactive } from "../widget-factory/reactiveValue.js";

/**
 * Generate CSS grid template string
 * @param {Object} options - Grid options
 * @returns {string} CSS grid value
 *
 * @example
 * grid({ columns: 3, gap: 16 })   // gap warns: it is not part of the shorthand
 * // "repeat(3, 1fr) / auto"
 *
 * @example
 * grid({ columns: '200px 1fr', rows: 'auto 100px', gap: { row: 16, column: 8 } })
 * // "200px 1fr / auto 100px"
 */
export const grid = (input = {}) => {
  const options = resolveReactive(input) || {};
  let columns = "";
  let rows = "";

  const columnsInput = resolveReactive(options.columns);
  const rowsInput = resolveReactive(options.rows);
  const gapInput = resolveReactive(options.gap);

  const trackList = (value, fallback, sized) => {
    if (typeof value === "number") {
      const count = Number.isFinite(value) ? Math.floor(value) : 0;
      return count > 0 ? `repeat(${count}, ${sized})` : fallback;
    }
    return value ? String(value) : fallback;
  };

  // Handle columns
  columns = trackList(columnsInput, "1fr", "1fr");

  // Handle rows
  rows = trackList(rowsInput, "auto", "auto");

  // `gap` is NOT part of the CSS `grid` shorthand: appending it made the whole
  // declaration invalid and the browser dropped the grid entirely. It is still
  // accepted (callers pass it), but it belongs on the element's `gap` prop, so
  // say so instead of silently returning a broken value.
  if (gapInput) {
    console.warn(
      '[grid] "gap" is not part of the CSS grid shorthand. Use the widget\'s gap prop (or `gap()`) together with this template.',
    );
  }

  return `${columns} / ${rows}`;
};

export default grid;

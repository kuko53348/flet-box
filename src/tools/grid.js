// tools/grid.js
import { resolveReactive } from "../widget-factory/reactiveValue.js";

/**
 * Generate CSS grid template string
 * @param {Object} options - Grid options
 * @returns {string} CSS grid value
 *
 * @example
 * grid({ columns: 3, gap: 16 })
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

  // Handle gap
  const gapPart = (value) => {
    const resolved = resolveReactive(value);
    if (typeof resolved === "number") return Number.isFinite(resolved) ? `${resolved}px` : "0px";
    return resolved ? String(resolved) : "0px";
  };
  let gap = "";
  if (gapInput) {
    if (typeof gapInput === "number") {
      gap = ` ${gapPart(gapInput)}`;
    } else if (typeof gapInput === "object") {
      gap = ` ${gapPart(gapInput.row)} ${gapPart(gapInput.column)}`;
    } else {
      gap = ` ${gapInput}`;
    }
  }

  return `${columns} / ${rows}${gap}`;
};

export default grid;

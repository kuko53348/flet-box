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

  // Handle columns
  if (columnsInput) {
    if (typeof columnsInput === "number") {
      columns = `repeat(${columnsInput}, 1fr)`;
    } else {
      columns = columnsInput;
    }
  } else {
    columns = "1fr";
  }

  // Handle rows
  if (rowsInput) {
    if (typeof rowsInput === "number") {
      rows = `repeat(${rowsInput}, auto)`;
    } else {
      rows = rowsInput;
    }
  } else {
    rows = "auto";
  }

  // Handle gap
  let gap = "";
  if (gapInput) {
    if (typeof gapInput === "number") {
      gap = ` ${gapInput}px`;
    } else if (typeof gapInput === "object") {
      gap = ` ${resolveReactive(gapInput.row) || 0}px ${resolveReactive(gapInput.column) || 0}px`;
    } else {
      gap = ` ${gapInput}`;
    }
  }

  return `${columns} / ${rows}${gap}`;
};

export default grid;

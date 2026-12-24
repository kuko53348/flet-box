/**
 * @file Row.js
 * @description Horizontal flex layout container (default `flex-direction: row`).
 * With `columns` it also lays its children out as a breakpoint-aware grid.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { toREM } from "../utils/units.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { BREAKPOINT_NAMES, currentBreakpoint, onBreakpointChange } from "../tools/breakpoints.js";

/**
 * One span or column count: a number, or a map resolved from the current
 * breakpoint down to the nearest smaller one that names it. With
 * `adaptive: false` a map is refused and the fallback is used instead.
 *
 * @param {number|Object} value
 * @param {number} fallback
 * @param {boolean} [adaptive=true]
 * @returns {number}
 */
const resolveStep = (value, fallback, adaptive = true) => {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    if (!adaptive) return fallback;
    const name = currentBreakpoint();
    for (let index = BREAKPOINT_NAMES.indexOf(name); index >= 0; index--) {
      const key = BREAKPOINT_NAMES[index];
      if (key in value) {
        const found = Number(value[key]);
        return Number.isFinite(found) && found > 0 ? found : fallback;
      }
    }
    return fallback;
  }
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : fallback;
};

export const Row = (props = {}, childrenArg) => {
  const {
    display = "flex",
    flexDirection = "row",
    // `auto`, like Column: a 100% default makes a Row nested in a Row claim
    // the whole parent as its flex base size and crush its siblings. Block
    // flow and cross-axis stretch already give it the full width where the
    // old default was load-bearing.
    width = "auto",
    height = "auto",
    boxSizing = "border-box",
    // A column count turns the row into a responsive grid. Without it the row
    // is exactly the flex row it always was.
    columns,
    gap,
    children: childrenProp,
    child,
    ...rest
  } = props;

  const positional =
    childrenArg !== undefined && child === undefined && childrenProp === undefined
      ? Array.isArray(childrenArg)
        ? childrenArg
        : [childrenArg]
      : null;
  const initialChildren =
    positional ??
    childrenProp ??
    (child !== undefined ? (Array.isArray(child) ? child : [child]) : []);

  const row = WidgetFactory({
    tag: "div",
    widgetName: "Row",
    display: display,
    flexDirection: flexDirection,
    width: width,
    height: height,
    boxSizing: boxSizing,
    // The grid mode owns the children (it wraps them in cells), so they are
    // handed to the factory only in the plain mode, unchanged.
    ...(columns === undefined
      ? {
          ...(gap !== undefined ? { gap } : {}),
          ...(positional !== null ? { children: positional } : {}),
          ...(childrenProp !== undefined ? { children: childrenProp } : {}),
          ...(child !== undefined ? { child } : {}),
        }
      : {}),
    ...rest,
  });

  if (columns === undefined) return row;

  let columnSpec = columns;
  let gutter = gap;
  let items = initialChildren;
  // Adaptive is on by default: `adaptive: false` keeps plain values and
  // refuses breakpoint maps, matching the engine's contract.
  const adaptiveOn = rest.adaptive !== false;

  /** Lays each child at its span of the current column count. */
  const layout = () => {
    const total = Math.max(1, Math.floor(resolveStep(columnSpec, 1, adaptiveOn)));
    while (row.firstChild) row.removeChild(row.firstChild);
    const spacing = Math.max(0, Number(gutter) || 0);
    row.style.flexWrap = "wrap";
    // No negative margin: the cells are border-box percentages with the
    // gutter as their own padding, so pulling the row out by gutter/2 only
    // made it gutter pixels wider than its container.
    items.forEach((item) => {
      if (!item || item.nodeType !== 1) return;
      const col = item._originalProps ? item._originalProps.col : undefined;
      const span = Math.min(total, Math.max(1, Math.floor(resolveStep(col, 1, adaptiveOn))));
      row.appendChild(
        WidgetFactory({
          tag: "div",
          width: (span / total) * 100 + "%",
          padding: toREM(spacing / 2),
          boxSizing: "border-box",
          flexShrink: 0,
          minWidth: 0,
          child: item,
        }),
      );
    });
  };
  layout();
  row.onUnmount(onBreakpointChange(layout));

  composeUpdate(row, ["columns", "gap", "children"], (next) => {
    if (next.columns !== undefined) columnSpec = next.columns;
    if (next.gap !== undefined) gutter = next.gap;
    if (next.children !== undefined) {
      items = Array.isArray(next.children) ? next.children : [next.children];
    }
    layout();
  });

  return row;
};

export default Row;

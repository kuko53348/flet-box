/**
 * @file SafeArea.js
 * @description Keeps content clear of the notch, the status bar and the home
 * indicator, using the device's own insets.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { toREM } from "../utils/units.js";

/** The edges `env(safe-area-inset-*)` names. */
const EDGES = ["top", "right", "bottom", "left"];

/**
 * Which edges to reserve: "all", one edge, or an array of them.
 *
 * @param {"all"|"top"|"right"|"bottom"|"left"|string[]} edges
 * @returns {string[]}
 */
const edgeList = (edges) => {
  if (edges === "all" || edges === undefined || edges === null) return EDGES;
  const list = Array.isArray(edges) ? edges : [edges];
  return EDGES.filter((edge) => list.includes(edge));
};

/**
 * A box that reserves the device's safe area on the edges you name.
 *
 * The inset is the browser's `env(safe-area-inset-*)`, so it is the real
 * notch/home-indicator geometry, plus `minimum` framework units for a screen
 * that wants a floor even on a device with no inset. It is padding (the
 * default) or margin, and only the requested edges are written.
 *
 * @param {Object} [props]
 * @param {HTMLElement} [props.child] - The content.
 * @param {"all"|"top"|"right"|"bottom"|"left"|Array} [props.edges="all"] - Edges to reserve.
 * @param {"padding"|"margin"} [props.mode="padding"] - How the inset is applied.
 * @param {number} [props.minimum=0] - Extra space, in framework units.
 * @returns {HTMLElement} The root.
 */
export const SafeArea = (props = {}) => {
  const { edges = "all", mode = "padding", minimum = 0, ...rest } = props;
  const wanted = edgeList(edges);
  const extra = Math.max(0, Number(minimum) || 0);
  const gap = extra > 0 ? ` + ${toREM(extra)}` : "";

  const spacing = {};
  for (const edge of wanted) {
    const name = `${mode}${edge.charAt(0).toUpperCase()}${edge.slice(1)}`;
    spacing[name] = `calc(env(safe-area-inset-${edge}, 0px)${gap})`;
  }

  return WidgetFactory({
    tag: "div",
    widgetName: "SafeArea",
    ...spacing,
    ...rest,
  });
};

export default SafeArea;

/**
 * @file Stack.js
 * @description Positioning container that paints its children in the same box.
 * The first child stays in the flow; every child after it floats over that
 * box, anchored by `alignment` or by its own edges. The box itself grows to
 * the far edge of its largest child, so a bigger layer never spills outside.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { ensureStackLayout, sizeStackToChildren } from "../utils/stackLayout.js";
import { composeUpdate } from "../utils/composeUpdate.js";

/**
 * Nine-point grid → [vertical anchor, horizontal anchor].
 * `alignment` turns the stack into a column flex container, so `justifyContent`
 * carries the top/center/bottom anchor and `alignItems` the left/center/right one.
 * Those same two rules are what places a floating child: an absolutely
 * positioned child of a flex container takes its static position from them, so
 * one map anchors both the in-flow child and every layer above it.
 */
const ALIGNMENTS = {
  "top-left": ["flex-start", "flex-start"],
  "top-center": ["flex-start", "center"],
  "top-right": ["flex-start", "flex-end"],
  "center-left": ["center", "flex-start"],
  center: ["center", "center"],
  "center-right": ["center", "flex-end"],
  "bottom-left": ["flex-end", "flex-start"],
  "bottom-center": ["flex-end", "center"],
  "bottom-right": ["flex-end", "flex-end"],
};

export const Stack = (props = {}, childrenArg) => {
  const {
    // Default layout
    position = "relative",
    display,
    boxSizing = "border-box",

    // Nine-point anchor for the children
    alignment,

    // Everything else
    ...rest
  } = props;

  // The corner a child with no edges of its own lands on. Flet's stack puts the
  // first control in the top-left, and a stack that anchored nothing would place
  // its floating children wherever the flow would have put them — which is the
  // bug this widget is meant to fix, not a default.
  const preset = ALIGNMENTS[alignment] ?? ALIGNMENTS["top-left"];

  // The preset sits before `...rest`, so an explicit `flexDirection`,
  // `justifyContent` or `alignItems` from the caller always overrides it;
  // `alignment` only fills the axes nobody claimed.
  const stack = WidgetFactory({
    tag: "div",
    widgetName: "Stack",
    position: position,
    display: display ?? "flex",
    boxSizing: boxSizing,
    flexDirection: "column",
    justifyContent: preset[0],
    alignItems: preset[1],
    ...(childrenArg !== undefined && rest.child === undefined && rest.children === undefined
      ? { children: Array.isArray(childrenArg) ? childrenArg : [childrenArg] }
      : {}),
    ...rest,
  });

  // The marker is what `stackLayout.js` floats every child but the first against.
  // It goes on the root, not on the children, because `update({ children })`
  // replaces the nodes and would take any per-node flag with it.
  ensureStackLayout();
  stack.setAttribute("data-fb-stack", "");

  // Measure after mount (and after every later update) so the box fits the
  // largest layer instead of only the first child. composeUpdate with no
  // widget-owned keys keeps the factory update intact and just schedules
  // the measurement for the next frame, once the new children are in place.
  const scheduleSize = () => {
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => sizeStackToChildren(stack));
    } else {
      sizeStackToChildren(stack);
    }
  };
  scheduleSize();
  // Re-measure on mount too: a stack built detached (async mount) measured
  // nothing on its first frame and stayed collapsed without another update.
  if (typeof stack.onMount === "function") stack.onMount(() => scheduleSize());
  composeUpdate(stack, ["alignment"], (next) => {
    if (next.alignment !== undefined) {
      const nextPreset = ALIGNMENTS[next.alignment] ?? ALIGNMENTS["top-left"];
      stack.style.justifyContent = nextPreset[0];
      stack.style.alignItems = nextPreset[1];
    }
    scheduleSize();
  });

  return stack;
};

export default Stack;

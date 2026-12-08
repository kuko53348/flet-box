/**
 * @file gridLayout.js
 * @description Cell bounds for `GridView`: one stylesheet rule, injected
 * once per document and removed when the last grid unmounts.
 *
 * Every direct child of a `[data-fb-grid]` is a cell: it may shrink below
 * its content (`min-*: 0`), it fits its grid area exactly
 * (`width`/`height: 100% !important` — the important is what lets the grid
 * override the inline size a widget declares for itself), and anything
 * still sticking out is clipped to the cell. A 300px image in a 160px
 * column fills the column instead of spilling over its neighbours, and a
 * small widget stretches to the whole cell. `itemAspectRatio` rides on a
 * custom property the rule reads, so the proportion lives on the items
 * (their width comes from the track; the ratio transfers it to a height).
 *
 * It lives in a stylesheet instead of on each cell because the grid's
 * children are rebuilt on every update: styles written onto the nodes
 * would leave with the nodes, and a rule reaches whatever arrives next.
 *
 * @module gridLayout
 */

/** `id` of the injected tag, so a guard can count it after HMR. */
const STYLE_ID = "fletbox-grid";

/** One rule, no lengths: nothing here scales with the root font size. */
const GRID_RULE = `[data-fb-grid] > * {
  min-width: 0;
  min-height: 0;
  max-width: 100%;
  max-height: 100%;
  width: 100% !important;
  height: 100% !important;
  overflow: hidden;
  aspect-ratio: var(--fb-grid-cell-aspect, auto);
}`;

/** Live grids keeping the rule alive; it goes when the last one unmounts. */
let gridRefs = 0;

/**
 * Inject the cell rule (once) and keep it while at least one grid lives.
 *
 * @returns {void}
 */
export function retainGridLayout() {
  if (typeof document === "undefined") return;
  gridRefs += 1;
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.setAttribute("data-widget", "GridView");
  style.textContent = GRID_RULE;
  document.head.appendChild(style);
}

/**
 * Release one grid's hold on the rule; the last release removes it.
 *
 * @returns {void}
 */
export function releaseGridLayout() {
  if (typeof document === "undefined") return;
  gridRefs = Math.max(0, gridRefs - 1);
  if (gridRefs > 0) return;
  document.getElementById(STYLE_ID)?.remove();
}

export default retainGridLayout;

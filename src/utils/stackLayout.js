/**
 * @file stackLayout.js
 * @description Makes a `Stack` paint its children in the same box.
 *
 * `Stack` is documented as the overlay container and `alignment` as the corner
 * every child is anchored to. Neither was true: the children arrived in normal
 * flow, so the second one landed under the first and the only way to actually
 * layer them was for each child to declare a `position` of its own.
 *
 * The rule takes every child but the first out of the flow. The first stays in
 * it because a Stack with no explicit `width`/`height` has to be sized by
 * something: with every child floating the box collapses to 0px and the overlay
 * disappears, which is the same bug wearing a different symptom. On top of
 * that, `sizeStackToChildren` grows the auto-sized axes to the largest
 * non-positioned child, so a bigger later layer never spills outside.
 *
 * A floating child that names no edge is placed at the container's `alignment`
 * point for free — an absolutely positioned child of a flex container takes its
 * static position from that container's own `justify-content`/`align-items`, so
 * the nine-point map in `Stack.js` anchors the layers without a second set of
 * rules. A child that does name an edge (`top`, `right`, …) keeps its own
 * declaration, and one that declares `position` inline outranks this rule, so
 * opting back into the flow is possible.
 *
 * It lives in a stylesheet instead of on each child because `update({ children })`
 * rebuilds them: styles written onto the nodes would leave with the nodes, and a
 * rule reaches whatever arrives next.
 *
 * @module stackLayout
 */

/** `id` of the injected tag, so a guard can count it after HMR. */
const STYLE_ID = "fletbox-stack";

/** One rule, no lengths: nothing here scales with the root font size. */
const STACK_RULE = `[data-fb-stack] > :not(:first-child) {
  position: absolute;
}`;

/**
 * Grow a stack to the far edge of its largest child.
 *
 * The first child stays in flow, so it alone sets the box — but a later
 * layer can be bigger than it (a 64px photo over a 32px icon), and then it
 * spills outside the stack's own box. Sizing the container to each child's
 * far edge (its offset plus its size) makes the box follow the largest
 * child, placed or not; only a child hung outside on a negative offset
 * keeps overflowing on purpose, like a badge straddling a corner. Explicit
 * width/height always win: the minimums only grow an auto-sized axis.
 *
 * @param {HTMLElement} stack - A `[data-fb-stack]` element.
 * @returns {void}
 */
export function sizeStackToChildren(stack) {
  if (typeof document === "undefined" || !stack?.isConnected) return;
  let maxW = 0;
  let maxH = 0;
  for (const child of stack.children) {
    const cs = getComputedStyle(child);
    const num = (value) => parseFloat(value) || 0;
    // A child pinned with its own edges still counts when it sits inside
    // the box (free placement in the editor, a layer dragged to a corner):
    // its far edge is what the box must reach. One hung outside on purpose
    // (negative offsets, a badge straddling the corner) keeps overflowing.
    // In-flow and floating layers measure by their far edge too, which for
    // them is just their size plus margins.
    if (child.offsetLeft < 0 || child.offsetTop < 0) continue;
    maxW = Math.max(maxW, child.offsetLeft + child.offsetWidth + num(cs.marginRight));
    maxH = Math.max(maxH, child.offsetTop + child.offsetHeight + num(cs.marginBottom));
  }
  // An explicit size wins over a minimum measured for the auto-sized past:
  // without clearing it, min-width keeps the old box alive after an update
  // sets width/height directly.
  if (stack.style.width) stack.style.minWidth = "";
  else if (maxW > 0) stack.style.minWidth = `${maxW}px`;
  if (stack.style.height) stack.style.minHeight = "";
  else if (maxH > 0) stack.style.minHeight = `${maxH}px`;
}

/**
 * Inject the overlay rule, once per document.
 *
 * No-ops outside a browser, so the package stays importable in Node.
 *
 * @returns {void}
 */
export function ensureStackLayout() {
  if (typeof document === "undefined") return;
  if (document.getElementById(STYLE_ID)) return;

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = STACK_RULE;
  document.head.appendChild(style);
}

export default ensureStackLayout;

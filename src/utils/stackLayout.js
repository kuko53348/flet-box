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
 * Grow a stack to its largest non-positioned child.
 *
 * The first child stays in flow, so it alone sets the box — but a later
 * layer can be bigger than it (a 64px photo over a 32px icon), and then it
 * spills outside the stack's own box. Sizing the container to the largest
 * child that carries no edge of its own (positioned children keep
 * overflowing on purpose, like a badge on a corner) matches what every
 * other stack implementation does. Explicit width/height always win: the
 * minimums only grow an auto-sized axis.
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
    // "Positioned" means the author pinned it with their own edges, which
    // land in the inline style. The computed insets cannot tell the two
    // apart: an absolutely positioned flex child reports its resolved
    // static position (real px) for offsets it never declared, which would
    // wrongly exclude every floating layer from the measurement.
    const inline = child.style || {};
    const positioned = cs.position === "absolute"
      && (inline.top || inline.right || inline.bottom || inline.left);
    if (positioned) continue;
    const num = (value) => parseFloat(value) || 0;
    maxW = Math.max(maxW, child.offsetWidth + num(cs.marginLeft) + num(cs.marginRight));
    maxH = Math.max(maxH, child.offsetHeight + num(cs.marginTop) + num(cs.marginBottom));
  }
  if (maxW > 0 && !stack.style.width) stack.style.minWidth = `${maxW}px`;
  if (maxH > 0 && !stack.style.height) stack.style.minHeight = `${maxH}px`;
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

/**
 * @file reconcile.js
 * @description Structural reuse for a rebuilt widget tree: when the new tree
 * has the same shape as the old one, the old elements take the new props
 * instead of being thrown away, so focus, scroll and the state inside a widget
 * survive a re-render. Anything else answers false and the caller keeps its
 * rebuild path.
 *
 * Only the prop-managed children are walked: the internals a widget builds for
 * itself (the native input of Input, its icons) are that widget's business and
 * are repainted by its own `update`, never adopted from outside.
 *
 * The first pass only validates; nothing is written until the whole tree is
 * known to be reusable, because a half-applied adoption cannot be undone.
 *
 * A node carrying a reactive prop is reused like any other: adopting it hands
 * the live value to update(), which paints the current value and registers (or
 * keeps) the binding to that key. Refusing those nodes made every app with one
 * bound prop replace its whole DOM on each re-render, so the shell and the
 * screen blinked instead of updating in place.
 */
import { isPropChild } from "../widget-factory/addChildren.js";

/** The children the app handed to a widget through props, in order. */
const propChildren = (node) =>
  Array.from(node.childNodes || []).filter((child) => isPropChild(child));

/**
 * Whether every node of `next` can be adopted by `current`: same node kind,
 * tag, widget name, key and prop children, and every element either speaks
 * `update` or is already byte-identical.
 *
 * @param {Node} current
 * @param {Node} next
 * @returns {boolean}
 */
export const canReuseTree = (current, next) => {
  if (!current || !next || current.nodeType !== next.nodeType) return false;
  if (current.nodeType === 3) return true;
  if (current.nodeType !== 1) return false;
  if (current.tagName !== next.tagName) return false;
  if ((current._widgetName || null) !== (next._widgetName || null)) return false;
  if (current.getAttribute("data-key") !== next.getAttribute("data-key")) return false;
  if (typeof current.update !== "function" && current.outerHTML !== next.outerHTML) {
    return false;
  }
  const currentKids = propChildren(current);
  const nextKids = propChildren(next);
  if (currentKids.length !== nextKids.length) return false;
  for (let index = 0; index < currentKids.length; index++) {
    if (!canReuseTree(currentKids[index], nextKids[index])) return false;
  }
  return true;
};

/**
 * Copies one node's props (and text) from the new tree onto the old one.
 * `child`/`children` stay out: the prop children are reconciled node by node.
 *
 * @param {Node} current
 * @param {Node} next
 * @returns {void}
 */
const adopt = (current, next) => {
  if (current.nodeType === 3) {
    if (current.nodeValue !== next.nodeValue) current.nodeValue = next.nodeValue;
    return;
  }
  if (typeof current.update === "function") {
    const patch = { ...next._originalProps };
    delete patch.child;
    delete patch.children;
    for (const key of Object.keys(current._originalProps || {})) {
      if (key === "child" || key === "children" || key in patch) continue;
      // A prop the new tree dropped is removed, not left stale.
      patch[key] = null;
    }
    current.update(patch);
  }
  const currentKids = propChildren(current);
  const nextKids = propChildren(next);
  for (let index = 0; index < currentKids.length; index++) {
    adopt(currentKids[index], nextKids[index]);
  }
};

/**
 * Adopts `next` into `current` when the shapes match.
 *
 * @param {Node} current - The tree on screen.
 * @param {Node} next - The freshly built tree.
 * @returns {boolean} true when `current` now carries `next` (and `next` may be
 *   discarded); false when the caller must rebuild.
 */
export const reconcileTree = (current, next) => {
  if (!canReuseTree(current, next)) return false;
  adopt(current, next);
  return true;
};

export default reconcileTree;

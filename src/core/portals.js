// core/portals.js
/**
 * Widget roots that live outside the app tree.
 *
 * Overlays (Modal, BottomSheet, SnackBar) append their root to
 * `document.body`, so `runApp`'s teardown, which walks the app tree, never
 * reaches them: a connected overlay survived every rebuild with its document
 * listeners and theme subscriptions, and the rebuilt tree had no reference to
 * close it. A widget that creates one registers it here and `runApp` disposes
 * of whatever is left before it paints the next tree.
 *
 * One registry for the whole page, like the global render callback: FletBox
 * drives a single app per document today (the Router is a singleton too).
 * @type {Set<HTMLElement>}
 */
const portals = new Set();

/**
 * Registers a detached widget root so the app teardown can dispose of it.
 *
 * @param {HTMLElement} element - The root appended outside the app tree.
 * @returns {Function} Unregister; safe to call more than once.
 */
export const registerPortal = (element) => {
  if (!element) return () => {};
  portals.add(element);
  return () => portals.delete(element);
};

/**
 * Hands over every registered portal and empties the registry.
 *
 * @returns {HTMLElement[]} The roots to tear down, in registration order.
 */
export const takePortals = () => {
  const all = [...portals];
  portals.clear();
  return all;
};

export default { registerPortal, takePortals };

/**
 * @file viewport.js
 * @description The viewport height unit for full-height shells.
 *
 * `100dvh` follows the browser toolbar/url bar (and the on-screen keyboard
 * where the engine applies it), while `100vh` is the fallback for engines
 * without dvh. Picking the value once at load keeps the inline styles
 * consistent; a caller-supplied height still wins in the shells.
 */

const supportsDvh =
  typeof CSS !== "undefined" &&
  CSS.supports &&
  CSS.supports("height", "100dvh");

/** The height unit the shells should use in this engine. */
export const VIEWPORT_HEIGHT = supportsDvh ? "100dvh" : "100vh";

/**
 * Applies the viewport min-height to an element, with the vh fallback.
 * Does not touch a height the caller set through a different property.
 *
 * @param {HTMLElement|null|undefined} el
 */
export const applyViewportHeight = (el) => {
  if (!el || !el.style) return;
  el.style.minHeight = VIEWPORT_HEIGHT;
};
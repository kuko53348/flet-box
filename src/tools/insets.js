/**
 * @file insets.js
 * @description The device safe-area insets as numbers, for the code that
 * positions things itself (a canvas, a floating control) instead of through CSS.
 */

const EDGES = ["top", "right", "bottom", "left"];

/**
 * The notch/status-bar/home-indicator insets, in CSS pixels.
 *
 * `env(safe-area-inset-*)` is only readable from CSS, so a hidden probe carries
 * the four values and they are read back from its computed padding. All zeros
 * on a device with no inset (or outside a browser).
 *
 * @returns {{ top: number, right: number, bottom: number, left: number }}
 */
export const getSafeAreaInsets = () => {
  const insets = { top: 0, right: 0, bottom: 0, left: 0 };
  if (typeof document === "undefined" || !document.body) return insets;
  const probe = document.createElement("div");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText =
    "position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none;" +
    "padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);";
  document.body.appendChild(probe);
  try {
    const style = getComputedStyle(probe);
    insets.top = parseFloat(style.paddingTop) || 0;
    insets.right = parseFloat(style.paddingRight) || 0;
    insets.bottom = parseFloat(style.paddingBottom) || 0;
    insets.left = parseFloat(style.paddingLeft) || 0;
  } finally {
    probe.remove();
  }
  return insets;
};
